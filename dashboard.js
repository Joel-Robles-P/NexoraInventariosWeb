const SUPABASE_URL =
'https://mbywcvtjngsrajmzxawu.supabase.co';

const SUPABASE_KEY =
'sb_publishable_Vj7owLMd5Gzv92Rs9TfWhA_b5PR8pTE';

const client =
supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const usuario =
    sessionStorage.getItem("usuario");

if (usuario) {
    document.getElementById(
        "nombreUsuario"
    ).innerText = "👤 " + usuario;
}

async function cargarKPIs() {

    const { count, error } =
    await client
        .from('stock_actual')
        .select('*', {
            count: 'exact',
            head: true
        });

        console.log("COUNT:", count);
        console.log("ERROR:", error);

    document.getElementById(
        'totalProductos'
    ).innerText = count;

    const { count: movimientos } =
    await client
        .from('movimientos_stock')
        .select('*', {
            count: 'exact',
            head: true
        });

    document.getElementById(
        'totalMovimientos'
    ).innerText = movimientos;

    const { count: bajoStock } =
    await client
        .from('stock_actual')
        .select('*', {
            count: 'exact',
            head: true
        })
        .lte('stock_actual', 20)
        .neq('familia', '06-ELECTRO')
        .neq('familia', '09-INFORMATICA')
        .neq('familia', '11-MOBILIARIO');

    document.getElementById(
        'bajoStock'
    ).innerText = bajoStock;

    const { data: vencimientos, error: errorVenc } =
    await client
        .from('stock_actual')
        .select('verificacion_vencimiento');

    const proximosVencer =
    vencimientos.filter(item => {

        const texto =
        (item.verificacion_vencimiento || '')
        .toUpperCase();

        return texto.startsWith('ALERTA') ||
            texto.startsWith('ADVERTENCIA');

    }).length;

    document.getElementById(
        'proximosVencer'
    ).innerText = proximosVencer;

    console.log(
        "PROXIMOS A VENCER:",
        proximosVencer
    );
}

async function cargarInventario(textoBusqueda = '') {

    let consulta =
    client
        .from('stock_actual')
        .select(`
            codigo_patrimonial,
            descripcion,
            familia,
            stock_actual,
            ubicacion,
            ultima_area_asignada,
            fecha_vencimiento,
            url
        `);

    if(textoBusqueda){

        consulta =
        consulta = consulta.or(`codigo_patrimonial.ilike.%${textoBusqueda}%,descripcion.ilike.%${textoBusqueda}%`
        );

    }

    const { data, error } =
    await consulta.limit(100);

    if (error) {

        console.error(error);

        return;

    }

    console.log("DATA:", data);
    console.log("ERROR:", error);
    console.log("PRIMER PRODUCTO:", data[0]);

    if (error) {

        console.error(error);
        return;

    }

    document.getElementById(
        "totalResultados"
    ).innerText =
        `${data.length} productos`;

    let html = '';


data.forEach(producto => {

    html += `
    <tr class="fila-producto"
        style="cursor:pointer"
        onclick="seleccionarFila(this); mostrarDetalle(
            '${producto.codigo_patrimonial ?? ''}',
            '${producto.descripcion ?? ''}',
            '${producto.familia ?? ''}',
            '${producto.stock_actual ?? 0}',
            '${producto.ubicacion ?? ''}',
            '${producto.ultima_area_asignada ?? ''}',
            '${producto.fecha_vencimiento ?? ''}',
            '${producto.url ?? ''}'
        )">

        <td>${producto.codigo_patrimonial ?? ''}</td>

        <td>${producto.descripcion ?? ''}</td>

        <td>${producto.stock_actual ?? ''}</td>

        <td>
        
        ${
            Number(producto.stock_actual) > 20
        
            ? '<span class="estado-disponible">Disponible</span>'
        
            : Number(producto.stock_actual) > 0
        
                ? '<span class="estado-bajostock">Bajo Stock</span>'
        
                : '<span class="estado-agotado">Agotado</span>'
        }
        
        </td>

        <td>${producto.ubicacion ?? ''}</td>
        <td>${producto.ultima_area_asignada ?? ''}</td>

    </tr>
    `;

});

    document.getElementById(
        'tablaInventario'
    ).innerHTML = html;
}

function cerrarSesion() {

    sessionStorage.removeItem(
        "logueado"
    );

    window.location.href =
        "index.html";

}

cargarKPIs();
cargarInventario();

function mostrarDetalle(
    codigo,
    descripcion,
    familia,
    stock,
    ubicacion,
    area,
    vencimiento,
    imagen
)
{

    document
        .querySelectorAll(".fila-producto")
        .forEach(fila => {

            fila.classList.remove(
                "fila-seleccionada"
            );

        });

    event.currentTarget.classList.add(
        "fila-seleccionada"
    );

    document.getElementById(
        "detalleCodigo"
    ).innerText = codigo;

    document.getElementById(
        "detalleDescripcion"
    ).innerText = descripcion;

    document.getElementById(
        "detalleFamilia"
    ).innerText = familia;

    document.getElementById(
        "detalleStock"
    ).innerText = stock;

    document.getElementById(
        "detalleUbicacion"
    ).innerText = ubicacion;

    let estadoHTML = '';
    
        if(Number(stock) > 20){
        
            estadoHTML =
            '<span class="estado-disponible">🟢 Disponible</span>';
        
        }
        else if(Number(stock) > 0){
        
            estadoHTML =
            '<span class="estado-bajostock">🟡 Bajo Stock</span>';
        
        }
        else{
        
            estadoHTML =
            '<span class="estado-agotado">🔴 Agotado</span>';
        
        }
    
    document.getElementById(
        "detalleEstado"
    ).innerHTML = estadoHTML;
    
    document.getElementById(
        "detalleArea"
    ).innerText = area || "-";

    document.getElementById(
        "detalleVencimiento"
    ).innerText =
        vencimiento
        ? vencimiento
        : "Sin vencimiento";

    document.getElementById(
        "detalleImagen"
    ).src =
        imagen &&
        imagen.trim() !== ""
        ? imagen
        : "img/image.png";

    cargarMovimientos(codigo);

}

async function cargarMovimientos(codigo){

    const { data, error } =
    await client
        .from('movimientos_stock')
        .select('*')
        .eq('codigo', codigo)
        .order('fecha', {
            ascending: false
        })
        .limit(100);

    if(error){

        console.error(error);
        return;

    }

    let html = '';

    data.forEach(mov => {

        html += `
        <tr>

            <td>${mov.fecha ?? ''}</td>

            <td>${mov.tipo_movimiento ?? ''}</td>

            <td>${mov.cantidad ?? ''}</td>

            <td>${mov.responsable_recepcion ?? ''}</td>

        </tr>
        `;

    });

    document.getElementById(
        'tablaMovimientos'
    ).innerHTML = html;

    console.log(
    "BUSCANDO MOVIMIENTOS DE:",
    codigo
);

}

let temporizadorBusqueda;

    document
    .getElementById("txtBuscar")
    .addEventListener("input", function(){

        clearTimeout(
            temporizadorBusqueda
        );

        const texto =
            this.value.trim();

        temporizadorBusqueda =
            setTimeout(() => {

                cargarInventario(
                    texto
                );

            }, 100);

});    

async function obtenerTodosLosRegistros(tabla) {
    let todos = [];
    let desde = 0;
    const bloque = 1000;

    while (true) {
        const { data, error } = await client
            .from(tabla)
            .select('*')
            .range(desde, desde + bloque - 1);

        if (error) {
            console.error(error);
            break;
        }

        if (!data || data.length === 0) {
            break;
        }

        todos.push(...data);

        if (data.length < bloque) {
            break;
        }

        desde += bloque;
    }

    return todos;
}

/*
async function exportarExcel() {

    const stock = await obtenerTodosLosRegistros('stock_actual');

    const movimientos = await obtenerTodosLosRegistros('movimientos_stock');

    console.log(`Stock: ${stock.length}`);
    console.log(`Movimientos: ${movimientos.length}`);

    const libro = XLSX.utils.book_new();

    const hojaStock = XLSX.utils.json_to_sheet(stock);

    const hojaMovimientos = XLSX.utils.json_to_sheet(movimientos);

    XLSX.utils.book_append_sheet(libro, hojaStock, 'Stock');
    XLSX.utils.book_append_sheet(libro, hojaMovimientos, 'Movimientos');

    XLSX.writeFile(libro, 'Nexora_Inventarios.xlsx');
}
*/
function ajustarColumnas(datos) {

    if (!datos || datos.length === 0) {
        return [];
    }

    return Object.keys(datos[0]).map(columna => {

        let ancho = columna.length;

        datos.forEach(fila => {

            const valor = fila[columna] ?? '';

            ancho = Math.max(
                ancho,
                String(valor).length
            );

        });

        return {
            wch: Math.min(ancho + 3, 50)
        };

    });

}

async function exportarExcel() {

    const stock =
        await obtenerTodosLosRegistros(
            'stock_actual'
        );

    const movimientos =
        await obtenerTodosLosRegistros(
            'movimientos_stock'
        );

    console.log(
        `Stock: ${stock.length}`
    );

    console.log(
        `Movimientos: ${movimientos.length}`
    );

    const libro =
        XLSX.utils.book_new();

    /*
    ========================
    HOJA RESUMEN
    ========================
    */

    const resumen = [

        {
            Indicador: 'Total Productos',
            Valor: stock.length
        },

        {
            Indicador: 'Total Movimientos',
            Valor: movimientos.length
        },

        {
            Indicador: 'Fecha Exportación',
            Valor: new Date()
                .toLocaleString()
        },

        {
            Indicador: 'Sistema',
            Valor: 'Nexora Inventarios'
        }

    ];

    const hojaResumen =
        XLSX.utils.json_to_sheet(
            resumen
        );

    hojaResumen['!cols'] = [
        { wch: 30 },
        { wch: 40 }
    ];

    /*
    ========================
    HOJA STOCK
    ========================
    */

    const hojaStock =
        XLSX.utils.json_to_sheet(
            stock
        );

    hojaStock['!autofilter'] = {
        ref: hojaStock['!ref']
    };

    hojaStock['!cols'] =
        ajustarColumnas(stock);

    /*
    ========================
    HOJA MOVIMIENTOS
    ========================
    */

    const hojaMovimientos =
        XLSX.utils.json_to_sheet(
            movimientos
        );

    hojaMovimientos['!autofilter'] = {
        ref: hojaMovimientos['!ref']
    };

    hojaMovimientos['!cols'] =
        ajustarColumnas(
            movimientos
        );

    /*
    ========================
    AGREGAR HOJAS
    ========================
    */

    XLSX.utils.book_append_sheet(
        libro,
        hojaResumen,
        'Resumen'
    );

    XLSX.utils.book_append_sheet(
        libro,
        hojaStock,
        'Stock'
    );

    XLSX.utils.book_append_sheet(
        libro,
        hojaMovimientos,
        'Movimientos'
    );

    XLSX.writeFile(
        libro,
        `Nexora_Inventarios_${
            new Date()
                .toISOString()
                .slice(0,10)
        }.xlsx`
    );

}



/*
async function exportarExcel(){

    const { data: stock } =
    await client
        .from('stock_actual')
        .select('*');

    const { data: movimientos } =
    await client
        .from('movimientos_stock')
        .select('*');

    const libro =
        XLSX.utils.book_new();

    const hojaStock =
        XLSX.utils.json_to_sheet(stock);

    const hojaMovimientos =
        XLSX.utils.json_to_sheet(movimientos);

    XLSX.utils.book_append_sheet(
        libro,
        hojaStock,
        "Stock"
    );

    XLSX.utils.book_append_sheet(
        libro,
        hojaMovimientos,
        "Movimientos"
    );

    XLSX.writeFile(
        libro,
        "Nexora_Inventarios.xlsx"
    );

}
*/
function seleccionarFila(fila){

    document
        .querySelectorAll(".fila-producto")
        .forEach(f => {

            f.classList.remove(
                "fila-seleccionada"
            );

        });

    fila.classList.add(
        "fila-seleccionada"
    );

}
