# Conectar Puerta Abierta a la base propia

## Situación comprobada el 18/12/2026

La versión online consultada en `registro.puertaabiertarecreando.org.ar`
utiliza el cliente de Supabase. La solicitud a `/api/auth/session` devuelve
una página de «No encontrado», no la respuesta del servicio PHP.
La usuaria confirmó que su base MySQL tiene tablas pero no registros.
No se ha accedido a esa base ni se ha importado información.

Una actualización de archivos **no traslada los datos**. No cambiar la aplicación
a PHP hasta preparar los registros y las cuentas en MySQL: el ingreso y los
listados usarán esa base, que actualmente está vacía.

## Lo que necesitamos antes del traslado

1. En phpMyAdmin, seleccionar la base propia → Exportar → Personalizado.
2. Elegir SQL y «Solo estructura», sin datos. Adjuntar ese archivo para comparar
   columnas, tipos y relaciones. No compartir contraseñas ni `api/config.php`.
3. Conservar una copia completa de los archivos del sitio y una exportación de
   la base propia fuera de la carpeta pública.
4. Confirmar en el hosting que existe `api/config.php` con la conexión a la
   base deseada. Quien administra el hosting debe verificarla allí; nunca
   incluir sus credenciales en el código del navegador ni en un ZIP público.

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

La preparación de archivos es independiente del traslado. La comparación
MySQL espera el archivo «Solo estructura»; la instalación, importación y
comprobación real esperan acciones de la usuaria o de quien administra su
hosting. No se debe anunciar que los datos ya están en MySQL antes de
verificarlos allí.