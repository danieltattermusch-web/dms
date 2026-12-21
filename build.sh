#!/bin/bash
# Ubuntu 24.04: apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange openjdk-21-jdk
# Usage: ./build.sh   (signing key: key/dmka.p12, password in key/heslo.txt; never publish the key folder)
set -e
cd "$(dirname "$0")"
J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out && mkdir -p out/gen out/stubs out/cls out/t
aapt package -f -m -J out/gen -M AndroidManifest.xml -S res -A assets -I $J -0 arsc -F out/raw.apk
javac -nowarn -source 8 -target 8 -bootclasspath $J -d out/stubs $(find stubs -name '*.java') 2>&1 | grep -v -i warning || true
javac -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath $J -cp out/stubs -d out/cls $(find src out/gen -name '*.java')
javac -encoding UTF-8 -cp out/cls -d out/t test/RulesTest.java && java -cp out/cls:out/t app.dmka.RulesTest
dalvik-exchange --dex --min-sdk-version=26 --output=out/classes.dex out/cls
(cd out && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 out/raw.apk out/al.apk
V=$(sed -n 's/.*versionCode="\([0-9]*\)".*/\1/p' AndroidManifest.xml)
apksigner sign --ks key/dmka.p12 --ks-type PKCS12 --ks-pass file:key/heslo.txt --out out/DMS-v$V.apk out/al.apk
apksigner verify --print-certs -v out/DMS-v$V.apk | grep -E "^Verif|SHA-256" 
ls -l out/DMS-v$V.apk
