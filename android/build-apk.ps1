$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppDir = Join-Path $Root 'app'
$ResDir = Join-Path $AppDir 'src\main\res'
$JavaDir = Join-Path $AppDir 'src\main\java'
$Manifest = Join-Path $AppDir 'src\main\AndroidManifest.xml'
$BuildDir = Join-Path $Root 'build'
$DistDir = Join-Path $Root 'dist'

$Sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$AndroidJar = Join-Path $Sdk 'platforms\android-37.0\android.jar'
$BuildTools = Join-Path $Sdk 'build-tools\36.0.0'
$Aapt2 = Join-Path $BuildTools 'aapt2.exe'
$D8 = Join-Path $BuildTools 'd8.bat'
$Zipalign = Join-Path $BuildTools 'zipalign.exe'
$Apksigner = Join-Path $BuildTools 'apksigner.bat'

$JdkBin = 'C:\Program Files\Android\Android Studio\jbr\bin'
$Javac = Join-Path $JdkBin 'javac.exe'
$Keytool = Join-Path $JdkBin 'keytool.exe'

foreach ($req in @($AndroidJar, $Aapt2, $D8, $Zipalign, $Apksigner, $Javac, $Keytool)) {
  if (-not (Test-Path $req)) {
    throw "Required Android build tool not found: $req"
  }
}

if (Test-Path $BuildDir) { Remove-Item -Recurse -Force $BuildDir }
New-Item -ItemType Directory -Force -Path $BuildDir, (Join-Path $BuildDir 'compiled'), (Join-Path $BuildDir 'gen'), (Join-Path $BuildDir 'classes'), (Join-Path $BuildDir 'dex'), $DistDir | Out-Null

Write-Host '[1/6] Compiling resources with aapt2...'
& $Aapt2 compile --dir $ResDir -o (Join-Path $BuildDir 'res.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

$BaseApk = Join-Path $BuildDir 'app-base.apk'
Write-Host '[2/6] Linking base APK & R.java...'
& $Aapt2 link `
  -I $AndroidJar `
  --manifest $Manifest `
  -R (Join-Path $BuildDir 'res.zip') `
  --java (Join-Path $BuildDir 'gen') `
  --auto-add-overlay `
  -o $BaseApk
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Write-Host '[3/6] Compiling Java sources...'
$JavaFiles = @()
$JavaFiles += Get-ChildItem -Recurse -Path $JavaDir -Filter *.java | ForEach-Object { $_.FullName }
$JavaFiles += Get-ChildItem -Recurse -Path (Join-Path $BuildDir 'gen') -Filter *.java | ForEach-Object { $_.FullName }
& $Javac -source 8 -target 8 -Xlint:-options -bootclasspath $AndroidJar -d (Join-Path $BuildDir 'classes') $JavaFiles
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

Write-Host '[4/6] Converting bytecode to classes.dex via d8...'
$ClassFiles = Get-ChildItem -Recurse -Path (Join-Path $BuildDir 'classes') -Filter *.class | ForEach-Object { $_.FullName }
& $D8 --lib $AndroidJar --min-api 26 --output (Join-Path $BuildDir 'dex') $ClassFiles
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

Write-Host '[5/6] Packaging classes.dex & aligning APK...'
$UnalignedApk = Join-Path $BuildDir 'app-unaligned.apk'
Copy-Item $BaseApk $UnalignedApk -Force

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$Zip = [System.IO.Compression.ZipFile]::Open($UnalignedApk, [System.IO.Compression.ZipArchiveMode]::Update)
try {
  $Entry = $Zip.GetEntry('classes.dex')
  if ($Entry) { $Entry.Delete() }
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($Zip, (Join-Path $BuildDir 'dex\classes.dex'), 'classes.dex', [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
} finally {
  $Zip.Dispose()
}

$AlignedApk = Join-Path $BuildDir 'app-aligned.apk'
& $Zipalign -f 4 $UnalignedApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

$Keystore = Join-Path $Root 'ehoser-plus.keystore'
if (-not (Test-Path $Keystore)) {
  Write-Host 'Creating signing keystore...'
  & $Keytool -genkey -v `
    -keystore $Keystore `
    -alias ehoserplus `
    -keyalg RSA -keysize 2048 -validity 10000 `
    -storepass ehoser24k -keypass ehoser24k `
    -dname 'CN=ehoser plus, OU=Mobile, O=ehoser, L=Berlin, ST=Berlin, C=DE'
  if ($LASTEXITCODE -ne 0) { throw 'keytool failed' }
}

Write-Host '[6/6] Signing & verifying APK...'
$FinalApk = Join-Path $DistDir 'ehoser-plus.apk'
& $Apksigner sign `
  --ks $Keystore `
  --ks-key-alias ehoserplus `
  --ks-pass pass:ehoser24k `
  --key-pass pass:ehoser24k `
  --out $FinalApk `
  $AlignedApk
if ($LASTEXITCODE -ne 0) { throw 'apksigner sign failed' }

& $Apksigner verify --verbose $FinalApk
if ($LASTEXITCODE -ne 0) { throw 'apksigner verify failed' }

Write-Host "SUCCESS: Built signed APK at $FinalApk ($([Math]::Round((Get-Item $FinalApk).Length / 1KB, 1)) KB)"
