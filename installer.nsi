Unicode true
!include "MUI2.nsh"
Name "Biblioteca Digital - Micaela Bastidas"
OutFile "dist-electron/Biblioteca-Digital-1.0.1-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\Biblioteca Digital"
RequestExecutionLevel user
SetCompressor zlib
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
Section "Biblioteca Digital"
 SetOutPath "$INSTDIR"
 File /r "dist-electron/win-unpacked/*"
 WriteUninstaller "$INSTDIR\Desinstalar.exe"
 CreateShortcut "$DESKTOP\Biblioteca Digital.lnk" "$INSTDIR\Biblioteca Digital - Micaela Bastidas.exe"
 CreateDirectory "$SMPROGRAMS\Biblioteca Digital"
 CreateShortcut "$SMPROGRAMS\Biblioteca Digital\Biblioteca Digital.lnk" "$INSTDIR\Biblioteca Digital - Micaela Bastidas.exe"
 CreateShortcut "$SMPROGRAMS\Biblioteca Digital\Desinstalar.lnk" "$INSTDIR\Desinstalar.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BibliotecaDigital" "DisplayName" "Biblioteca Digital - Micaela Bastidas"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BibliotecaDigital" "UninstallString" '$\"$INSTDIR\Desinstalar.exe$\"'
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BibliotecaDigital" "DisplayVersion" "1.0.1"
SectionEnd
Section "Uninstall"
 Delete "$DESKTOP\Biblioteca Digital.lnk"
 RMDir /r "$SMPROGRAMS\Biblioteca Digital"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BibliotecaDigital"
 RMDir /r "$INSTDIR"
SectionEnd
