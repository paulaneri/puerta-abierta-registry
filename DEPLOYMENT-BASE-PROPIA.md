# Conectar Puerta Abierta a la base propia

## Situación comprobada el 23/12/2026

La versión online consultada en `registro.puertaabiertarecreando.org.ar`
utiliza el cliente de Supabase. La solicitud a `/api/auth/session` devuelve
una página de «No encontrado», no la respuesta del servicio PHP.
La usuaria confirmó que su base MySQL tiene tablas pero no registros.
No se ha accedido a esa base ni se ha importado información.

La usuaria confirmó el 23/12/2026 que puede entrar al administrador de
archivos y que no existe la carpeta `api` en la carpeta del sitio revisada.
Esto explica la ausencia del servicio consultado. Crear una carpeta vacía
no lo resuelve: faltan los servicios y su configuración privada en el hosting.

La usuaria también confirmó PHP 8.0 o superior para el dominio. Esto cumple
el mínimo de las funciones PHP utilizadas, pero no comprueba PDO MySQL,
las credenciales de conexión ni un acceso real a la base propia.

La consulta de origen de hoy muestra 72 participantes, 20 profesionales,
142 registros de Centro de Día, 1 registro de Trabajo de Campo, 471 fotos
registradas y 4 perfiles. Son cantidades de filas, no una comprobación de
que los archivos de fotos se hayan copiado. El archivo JavaScript online
incluye 1.4.7, pero no el cliente PHP: la versión por sí sola no demuestra
que la aplicación utilice MySQL.

Una actualización de archivos **no traslada los datos**. No cambiar la aplicación
a PHP hasta preparar los registros y las cuentas en MySQL: el ingreso y los
listados usarán esa base, que actualmente está vacía.

## Lo que necesitamos antes del traslado

1. Ya se recibió y comparó `puerta_registro.sql`; mantenerlo privado porque
   incluye información de una cuenta. No volver a pedirlo mientras el esquema
   del hosting no haya cambiado.
2. PHP 8.0 o superior ya está confirmado por la usuaria. Verificar PDO MySQL
   durante la instalación. Falta `api/`; habrá que instalar sus servicios y sus reglas de direcciones
   al mismo nivel que `index.html`, sin activar todavía el cliente PHP.
3. Conservar una copia completa de los archivos del sitio y una exportación de
   la base propia fuera de la carpeta pública.
4. Preparar en el hosting `api/config.php` con la conexión a la base deseada,
   dado que no existe la carpeta `api`. Quien administra el hosting debe
   configurar sus valores allí; nunca
   incluir sus credenciales en el código del navegador ni en un ZIP público.

## Diferencias de estructura confirmadas

El archivo MySQL recibido contiene las tablas operativas, pero le faltan:

- `actividades.hora_limite`.
- `mujeres.hijos_detalle`.
- `trabajo_campo.ubicaciones`.
- `creado_por` en `albumes`, `cargos_profesionales`, `centro_dia`,
  `contactos`, `duplas_acompanamiento`, `equipo`, `etiquetas_gastos`,
  `eventos`, `fotos_album`, `gastos`, `lugares`, `mujeres`,
  `nacionalidades`, `reuniones_semanales` y `trabajo_campo`.

No ejecutar ALTER ni importar datos sin respaldo y comprobación del esquema
actual del hosting. Estos campos deben incorporarse conservando las tablas.

## Incompatibilidades PHP que deben resolverse antes de activar MySQL

- `useRoles` consulta y modifica `user_roles`, pero el router PHP bloquea
  esa tabla y no tiene el endpoint administrativo indicado en sus comentarios.
  No quitar el bloqueo: implementar lectura propia y acciones de administración
  autorizadas antes de probar acceso y perfiles.
- La gestión de perfiles escribe en `profiles`, pero la configuración PHP
  actual no permite esas operaciones. La configuración privada del hosting
  no está incluida en el paquete y no se debe sobrescribir para arreglarlo.
- La galería pagina con `.range()`; el cliente PHP no lo implementa.
  La descarga de documentos utiliza `.createSignedUrl()`, también ausente.
  Las alternativas deben conservar la privacidad y probarse con archivos reales.
- La pantalla de respaldo apunta directamente a una función de Supabase.
  No usar ese botón como respaldo de MySQL; tomar el respaldo desde phpMyAdmin
  hasta disponer de una alternativa verificada para el hosting.
- Revisar permisos por registro: el borrado PHP de Trabajo de Campo no filtra
  autoría para trabajador, y varias operaciones de coordinador están bloqueadas.
  No asumir que los permisos del entorno de Supabase se trasladan solos.
- El código actual usa `str_starts_with`, que requiere PHP 8.0 o superior,
  además de PDO MySQL. Verificar una versión mantenida de PHP en el hosting.

Esta revisión es de código; no equivale a probar estos servicios en el servidor
propio. Mantener la aplicación conectada al origen hasta resolver estos puntos.

## Orden de trabajo

1. Comparar el esquema de origen y el MySQL real; adaptar la importación sin
   eliminar las tablas actuales ni ejecutar un instalador.
2. Acordar un período sin nuevas cargas para tomar una copia final consistente.
3. Trasladar registros conservando identificadores, autorías, relaciones y
   fechas. Verificar cantidades por tabla antes de cambiar la conexión.
4. Preparar las cuentas de acceso. Los registros de `profiles` no son por sí
   solos cuentas de PHP: este sistema también utiliza `auth_users` y
   `user_roles`. No crear cuentas nuevas con identificadores distintos de los
   utilizados por los registros. Definir cómo se entregarán las contraseñas
   sin publicarlas ni incluirlas en instrucciones compartidas.
5. Copiar fotos y documentos de forma privada al hosting, manteniendo las
   rutas o adaptándolas. Las filas de `fotos_album` no contienen los archivos.
   Verificar que otra usuaria pueda ver una foto y que los documentos privados
   sigan protegidos. No eliminar las copias de origen.
6. Instalar los servicios PHP y sus reglas de direcciones conservando
   `api/config.php`, fotos, documentos y reglas propias del hosting.
7. Subir la aplicación compilada para PHP. Comprobar ingreso, modificación de
   un registro y su presencia en phpMyAdmin. Solo después habilitar las cargas.

## Preparación de archivos (para quien mantiene el código)

```bash
bun run build:php /tmp/puerta-abierta-php
```

La carpeta de salida debe ser nueva. La tarea compila con
`VITE_BACKEND_MODE=php` y `VITE_PHP_API_URL=/api`, comprueba el cliente elegido
y agrega los servicios PHP mediante una lista explícita de archivos. No
incluye `api/config.php`, instaladores ni archivos de usuarias. El comando
normal `build` sigue siendo para el entorno de Lovable.

Copiar el **contenido** de la carpeta de salida al directorio del dominio,
con `index.html`, `api/` y `storage/` al mismo nivel. Mostrar archivos ocultos
para incluir `.htaccess`. Subir primero los recursos, luego los servicios y
por último `index.html`. No usar sincronización que borre archivos ausentes
del paquete. Si hay reglas personalizadas, combinar las de direcciones con
ellas en lugar de reemplazarlas a ciegas.

## Estado

La preparación de archivos es independiente del traslado. El esquema recibido
ya está comparado. Resolver las incompatibilidades PHP antes de activar la
conexión; la instalación, importación y comprobación real requieren acceso al
hosting. No se debe anunciar que los datos ya están en MySQL antes de
verificarlos allí.