# Guía para principiantes — Agent Platform 0.3.0

Esta guía es para instalar Agent Platform en una computadora que ya tiene Antigravity. No necesitas saber programar, pero sí seguir los pasos con calma.

## ¿Qué es Agent Platform?

Es un paquete de agentes y herramientas para Antigravity. Incluye seis agentes, 18 skills, políticas centrales y workflows. No es una aplicación independiente: funciona dentro de Antigravity.

## Antes de empezar

Necesitas:

1. Antigravity instalado y abierto al menos una vez.
2. Antigravity CLI instalado y disponible en la terminal como `agy`.
3. El archivo ZIP completo de Agent Platform 0.3.0.
4. Conexión a internet durante la instalación si Antigravity necesita descargar o registrar componentes.

**No compartas contraseñas, tokens, claves API ni archivos personales con una IA.** Si una IA te pide esos datos, no se los envíes.

## Paso 1. Extraer el ZIP

- Busca `Agent-Platform-Portable-0.3.0.zip`.
- Haz clic derecho y selecciona **Extraer aquí** o **Extraer en...**.
- Abre la carpeta extraída `Agent-Platform-Portable`.

Debes ver, entre otros, estos elementos:

- `plugin/`
- `installers/`
- `factory-source/`
- `README.md`
- `VERSION`
- `manifest.json`
- `SHA256SUMS`

No ejecutes el instalador desde dentro del ZIP sin extraerlo.

## Paso 2. Comprobar Antigravity CLI

Abre una terminal y ejecuta:

```bash
agy --version
```

En Windows, abre PowerShell y ejecuta el mismo comando:

```powershell
agy --version
```

Si aparece una versión, continúa. Si dice que `agy` no se reconoce o que el comando no existe, detente: falta instalar/configurar Antigravity CLI o agregarlo al PATH. Pide ayuda para ese paso; no descargues ejecutables de sitios desconocidos.

## Paso 3A. Instalar en Linux

1. Abre la carpeta extraída `Agent-Platform-Portable`.
2. Haz clic derecho en un espacio vacío y elige **Abrir en terminal** (el nombre puede variar).
3. Ejecuta:

```bash
chmod +x installers/install.sh
./installers/install.sh
```

4. Lee el mensaje de validación.
5. Cuando pregunte `¿Instalar Agent Platform 0.3.0? [y/N]`, escribe `y` y presiona Enter solo si quieres continuar.

## Paso 3B. Instalar en Windows

1. Abre la carpeta extraída `Agent-Platform-Portable`.
2. Haz clic en la barra de dirección del Explorador, escribe `powershell` y presiona Enter. Se abrirá PowerShell en esa carpeta.
3. Ejecuta:

```powershell
.\installers\install.ps1
```

4. Si Windows impide ejecutar el script, no cambies políticas globales del equipo. Puedes abrir PowerShell normal y, solo para esa ventana, ejecutar:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\installers\install.ps1
```

5. Cuando pregunte si deseas instalar, escribe `y` y presiona Enter.

**Nota:** el instalador de Windows está incluido, pero esta versión no ha sido probada en una máquina Windows real. Si aparece un error, copia el mensaje completo y solicita diagnóstico antes de repetir o cambiar configuraciones.

## Paso 4. Comprobar la instalación

En una terminal o PowerShell ejecuta:

```bash
agy plugin list
```

Busca `Agent Platform` y comprueba que la versión sea `0.3.0`.

También puedes ejecutar el verificador incluido. Necesitas Python 3:

Linux:

```bash
python3 installers/verify.py
```

Windows:

```powershell
python installers\verify.py
```

El verificador comprueba los componentes del paquete y ejecuta la validación estricta de Antigravity. Si falla porque no encuentra `agy`, revisa primero el Paso 2.

## Si ya existe Agent Platform instalado

El instalador está diseñado para detenerse si encuentra una instalación en la ruta de destino. **No borres ni reemplaces carpetas para forzar la instalación.** Primero consulta cómo respaldar y actualizar la versión existente.

## Si algo falla

1. No ejecutes comandos que borren carpetas, cambien permisos de todo el sistema o desinstalen Antigravity.
2. Copia el error completo (puedes ocultar tu nombre de usuario o rutas personales).
3. Comparte el error con una IA junto con el prompt del archivo `PROMPT-PARA-IA.txt`.
4. Sigue solo pasos que entiendas y que no impliquen borrar o sobrescribir tu configuración.

## Qué incluye el paquete

- 2 coordinadores principales: Personal Orchestrator y Hackathon Orchestrator.
- 4 agentes especialistas: Software Engineer, Security Analyst, Independent Validator y Technical Teacher V2.
- 18 skills.
- 6 políticas centrales.
- 7 workflows de hackatón.
- Instaladores para Linux/macOS y Windows.

El directorio `plugin/` contiene el plugin que Antigravity instala. `factory-source/` contiene materiales fuente, perfiles, documentación y workflows; no necesitas moverlo manualmente para instalar el plugin.
