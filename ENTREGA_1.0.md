# Biblioteca Digital 1.0: edición local académica

## Instalar

- Windows 64 bits: ejecutar `Biblioteca-Digital-1.0.0-Setup-x64.exe`. Se instala para el usuario actual y crea accesos en Inicio y en el escritorio. El ejecutable no tiene firma de un editor certificado. El instalador se construyó en Linux; falta su aceptación en una máquina Windows real.
- Pop!_OS/Ubuntu 64 bits: abrir la carpeta del paquete y ejecutar `sudo apt install ./biblioteca-digital_1.0.0_amd64.deb`. Después buscar Biblioteca Digital en el menú de aplicaciones.
- No hace falta iniciar Angular ni instalar Node.js para utilizar los instaladores.

## Acceso de demostración

Usuario: `admin`. Contraseña: `admin123`. Las cuentas iniciales son de demostración académica. Esta versión requiere revisión adicional de seguridad y gestión de cuentas antes de utilizar datos reales de estudiantes.

## Cargar un material

1. Entrar a Administración y elegir Registrar nuevo material.
2. Pulsar el selector de archivo y elegir desde Documentos, Descargas u otra carpeta.
3. Completar título, descripción, área y grado; guardar en el catálogo.
4. Buscar el título en Biblioteca digital y abrir Ver detalle para descargarlo.

Formatos admitidos: PDF, DOCX, PPT, PPTX, EPUB, TXT, ODT, MP4, MP3, JPG/JPEG y PNG. Máximo: 100 MiB (104857600 bytes). Los formatos binarios principales requieren firma compatible con su extensión. No se realiza análisis antivirus. Los videos se consultan en Videos educativos.

## Qué se verificó el 1 de diciembre de 2026

- 43 pruebas automatizadas aprobadas en 17 archivos.
- Compilación Angular correcta; advertencia de tamaño inicial de 535,68 kB frente al presupuesto de 500 kB.
- Ejecutable Linux empaquetado: abre el selector, rechaza `.exe`, guarda un PDF real, lo descarga sin alterar sus bytes y lo conserva después de cerrar y reabrir el programa.
- El archivo de prueba y su catálogo se guardaron en un perfil temporal; no forman parte del instalador.

## Correcciones

- Los clics dentro de los diálogos ya no llegan al fondo que cancelaba el selector y el envío de formularios.
- Origen local estable en 127.0.0.1:47831 para conservar IndexedDB/localStorage al reiniciar.
- Una sola instancia y error visible si el puerto está ocupado.
- Ruta de Angular compatible con app.asar y dependencias Express incluidas en el paquete.
- Sandbox del renderer habilitado.
- Misión y visión propuestas incorporadas a la página institucional.

## Alcance y datos

Es una edición local académica. La sincronización central y PostgreSQL todavía no están implementados. La interfaz actual conserva catálogo y archivos en localStorage/IndexedDB; el módulo SQLite de Electron sigue siendo una capa separada. No debe afirmarse que la integración completa de datos está terminada.

El respaldo JSON de la interfaz no incluye los archivos binarios adjuntos. No borrar los datos de la aplicación ni el perfil del navegador: allí se conservan los materiales. La desinstalación de Windows conserva el perfil del usuario. La migración automática de datos de versiones que usaban puertos aleatorios no está implementada.

## Desarrollo

`npm ci`, `npm test`, `npm run build` y `npm run desktop` desde la raíz. `npm run build` genera Angular y empaqueta Express en `client/electron/vendor-express.cjs`.

El instalador Windows de esta entrega se generó con NSIS utilizando `installer.nsi` y el directorio `dist-electron/win-unpacked`. La prueba `desktop-check.cjs` contiene rutas del entorno de verificación y debe ajustarse antes de ejecutarse en otro equipo.
