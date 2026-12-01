# FORMA — concepto de tienda de moda

Proyecto de portfolio de **AAAIServices**. FORMA es una marca ficticia de ropa inspirada en la
arquitectura; esta web muestra su tienda completa: portada, lookbook, catálogo con filtros,
fichas de producto, cesta y un final de compra **simulado**.

Todo es ficticio: marca, prendas, precios, existencias e imágenes. No se piden datos personales
ni de pago y no se registra ningún pedido.

## Ejecutar

```
node server.mjs        # http://localhost:4173
```

No hay dependencias ni paso de compilación. Cualquier servidor estático sirve.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `index.html` | Estructura base: cabecera, diálogos de menú y cesta |
| `css/styles.css` | Sistema visual, retícula, movimiento y estados |
| `js/data.js` | Colecciones, prendas, existencias simuladas y conjuntos del lookbook |
| `js/app.js` | Enrutador, vistas, cesta, filtros, lookbook y transiciones |
| `tools/build-images.mjs` | Genera las 54 ilustraciones SVG en `assets/img/` |
| `assets/img/p-*-lateral.webp`, `p-*-espalda.webp` | Veinte vistas adicionales generadas para las diez prendas |

Las ilustraciones SVG están generadas por código con una sola figura, una sola luz y un mismo
fondo de estudio. Para regenerarlas tras cambiar `js/data.js`:

```
node tools/build-images.mjs
```

Las fichas de producto suman dos vistas fotográficas conceptuales por prenda: tres cuartos lateral
y espalda. Estos WebP son recursos independientes y no los sobrescribe `build-images.mjs`.

Para sustituir las ilustraciones del catálogo o el lookbook por fotografía, mantén los nombres y
proporciones de sus SVG (4:5 en producto y lookbook, 8:5 en piezas destacadas).
