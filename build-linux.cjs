const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const base=fs.mkdtempSync('/tmp/biblioteca-deb-');
const target=path.join(base,'opt/biblioteca-digital');
fs.mkdirSync(target,{recursive:true});
fs.cpSync('dist-electron/linux-unpacked',target,{recursive:true});
fs.chmodSync(path.join(target,'chrome-sandbox'),0o4755);
fs.mkdirSync(path.join(base,'DEBIAN'));
fs.writeFileSync(path.join(base,'DEBIAN/control'),`Package: biblioteca-digital
Version: 1.0.1
Architecture: amd64
Maintainer: Equipo Biblioteca Digital
Section: education
Priority: optional
Depends: libgtk-3-0, libnss3, libxss1, libgbm1
Description: Biblioteca Digital de la I.E. Micaela Bastidas Puyucahua
 Catalogo educativo local con carga de materiales y consulta sin Internet.
`);
fs.mkdirSync(path.join(base,'usr/share/applications'),{recursive:true});
fs.writeFileSync(path.join(base,'usr/share/applications/biblioteca-digital.desktop'),`[Desktop Entry]
Type=Application
Name=Biblioteca Digital
Comment=Biblioteca de la I.E. Micaela Bastidas Puyucahua
Exec="/opt/biblioteca-digital/biblioteca-digital" %U
Terminal=false
Categories=Education;
`);
execFileSync('dpkg-deb',['--build','--root-owner-group',base,'dist-electron/biblioteca-digital_1.0.1_amd64.deb'],{stdio:'inherit'});
