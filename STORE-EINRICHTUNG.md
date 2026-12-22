# Ehoser Store

Im bestehenden Adminbereich erscheint ein Formular für Android-Apps und Store-Updates. Zugriff erfordert die vorhandene Admin-Anmeldung.

## Server

Die Erweiterung benötigt die vorhandene Datenbank sowie `SUPABASE_URL` und `SUPABASE_SERVICE_ROLE_KEY` im Server-Hosting. Der Schlüssel bleibt auf dem Server. Der öffentliche Storage-Bucket `ehoser-store` wird beim ersten Upload angelegt. Dateien werden mit einer zeitlich begrenzten Upload-URL direkt zum Speicher übertragen. APKs dürfen bis zu 200 MB, Bilder bis zu 10 MB groß sein. Der Supabase-Tarif muss diese Dateigrößen unterstützen.

Metadaten werden unter `store_catalog_v1` im bestehenden Settings-Speicher gespeichert. Ein erneuter App-Upload mit demselben Paketnamen ersetzt den Katalogeintrag. Dateien und Veröffentlichungen sind öffentlich abrufbar.

## Android

Die Store-App ruft `https://ehoser.de/api/store/catalog` beim Öffnen ab und aktualisiert den sichtbaren Katalog jede Minute. Der letzte erfolgreiche Stand bleibt lokal gespeichert. Bei einer anderen Server-Domain muss `CatalogUrl` in `Catalog.kt` angepasst werden. Die Server-Erweiterung und die neue Store-APK müssen beide veröffentlicht werden.

Updates benötigen einen höheren Android-VersionCode, denselben Paketnamen und denselben Signaturschlüssel wie die installierte Store-App. Die aktuelle Entwicklungsversion ist 1.2 mit VersionCode 80 und Paketnamen `de.ehoser.store.debug`. Android verlangt die Bestätigung der Installation. Die APK wird vor der Installation auf Paketnamen und bei Updates auf Version geprüft. Ab Android 9 wird zusätzlich der Signaturschlüssel vorab geprüft. Android selbst prüft bei jedem Update die Signatur.

## Prüfung

JavaScript-Syntax wurde geprüft. Die Android-App wurde gebaut. Ein vollständiger Upload gegen den produktiven Speicher wurde nicht ausgeführt. Der Live-Abruf von `https://ehoser.de/api/store/catalog` antwortete während der Umsetzung mit HTTP 403.
