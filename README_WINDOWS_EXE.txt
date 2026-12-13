UYANIK — WINDOWS SETUPLI EXE PAKETI (ELECTRON + NSIS)
=====================================================

YONTEM 1: Windows Bilgisayarda Tek Tikla Setup EXE Uretme
1. ZIP dosyasini bir klasore cikartin (Node.js 20+ kurulu olmali).
2. build-windows-exe.bat dosyasina cift tiklayin.
3. Islem bitince kurulum dosyaniz su klasorde hazir olur:
   release\Uyanik Setup 1.0.0.exe

YONTEM 2: Bulutta Derleme (GitHub Actions)
1. Bu ZIP icerigini yeni bir GitHub deposuna yukleyin.
2. Actions sekmesinden "Build Uyanik Windows Setup EXE" isini calistirin.
3. Cikan Artifacts altindaki "uyanik-windows-setup-exe" paketini indirin.

NOT: Kurulum sihirbazi masaustu ve Baslat Menusu kisayolu olusturur.
Tum yerel veriler cihaz icinde saklanir.
