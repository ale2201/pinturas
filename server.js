const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const path = require('path');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors({origin: [
    'http://localhost:3000',
    'https://pinturas-bbbc48b619c7.herokuapp.com/' // Reemplaza con tu URL de Heroku
  ],
  credentials: true
}));
app.use(express.json());
app.use(express.static(__dirname));

// Configuración de la base de datos PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { 
    rejectUnauthorized: false 
  } : false
        
});
pool.connect((err, client, release) => {
  if (err) {
    console.error('Error de conexión a la base de datos:', err);
  } else {
    console.log('✅ Conectado exitosamente a Supabase PostgreSQL');
    release();
  }

});
// Middleware de validación - ¡DEFINIR ANTES DE USAR!
const validatePaintData = (req, res, next) => {
  const { marca, codigo } = req.body;
  
  if (!marca || !codigo) {
    return res.status(400).json({ 
      error: 'Los campos marca y código son obligatorios' 
    });
  }
  
  next();
};

// Manejo de errores no capturados
process.on('unhandledRejection', (err) => {
  console.error('Error no manejado:', err);
  process.exit(1);
});

// Endpoint de salud
app.get('/api/health', async (req, res) => {
  try {
    // Verificar conexión a la base de datos
    await pool.query('SELECT 1');
    res.json({ 
      status: 'OK', 
      message: 'Servidor y base de datos conectados correctamente',
      database: 'Supabase PostgreSQL'
    });
  } catch (err) {
    res.status(500).json({ 
      status: 'Error', 
      message: 'Error de conexión a la base de datos',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// ==================== ENDPOINTS PARA BÚSQUEDA ====================

app.get('/api/bases', async (req, res) => {
    try {
        const query = `
            SELECT marca, codigo, color, 
                   base1, base2, base3, base4, base5, base6,
                   base7, base8, base9, base10
            FROM bases 
            ORDER BY marca, codigo
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error('Error al obtener bases:', err);
        res.status(500).json({ error: 'Error al obtener bases' });
    }
});

app.get('/api/detalles/:marca/:codigo', async (req, res) => {
    try {
        const { marca, codigo } = req.params;
        
        const query = `
            SELECT 
                b.marca, b.codigo, b.color,
                b.base1, b.base2, b.base3, b.base4, b.base5,
                b.base6, b.base7, b.base8, b.base9, b.base10,
                c.base1 as cantidad1, c.base2 as cantidad2, c.base3 as cantidad3,
                c.base4 as cantidad4, c.base5 as cantidad5, c.base6 as cantidad6,
                c.base7 as cantidad7, c.base8 as cantidad8, c.base9 as cantidad9,
                c.base10 as cantidad10
            FROM bases b
            JOIN cantidades c ON b.marca = c.marca AND b.codigo = c.codigo
            WHERE b.marca = $1 AND b.codigo = $2
        `;
        
        const result = await pool.query(query, [marca, codigo]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Registro no encontrado' });
        }
        
        const row = result.rows[0];
        const bases = {};
        const cantidades = {};
        
        for (let i = 1; i <= 10; i++) {
            bases[`base${i}`] = row[`base${i}`];
            cantidades[`base${i}`] = row[`cantidad${i}`];
        }
        
        res.json({
            bases: bases,
            cantidades: cantidades,
            marca: row.marca,
            codigo: row.codigo,
            color: row.color
        });
    } catch (err) {
        console.error('Error al obtener detalles:', err);
        res.status(500).json({ error: 'Error al obtener detalles' });
    }
});

app.get('/api/bases/search', async (req, res) => {
    try {
        const { marca, codigo, color } = req.query;
        
        let query = `
            SELECT marca, codigo, color, 
                   base1, base2, base3, base4, base5, base6,
                   base7, base8, base9, base10
            FROM bases 
            WHERE 1=1
        `;
        const params = [];
        
        if (marca) {
            params.push(`%${marca}%`);
            query += ` AND marca ILIKE $${params.length}`;
        }
        
        if (codigo) {
            params.push(`%${codigo}%`);
            query += ` AND codigo ILIKE $${params.length}`;
        }
        
        if (color) {
            params.push(`%${color}%`);
            query += ` AND color ILIKE $${params.length}`;
        }
        
        query += ` ORDER BY marca, codigo`;
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error('Error en búsqueda:', err);
        res.status(500).json({ error: 'Error en búsqueda' });
    }
});

// ==================== ENDPOINTS PARA EDICIÓN ====================

// Endpoints CRUD para la tabla 'bases'
app.get('/api/editor/bases', async (req, res) => {
    try {
        const query = `
            SELECT id, marca, codigo, color, 
                   base1, base2, base3, base4, base5, base6,
                   base7, base8, base9, base10
            FROM bases 
            ORDER BY marca, codigo
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error('Error al obtener bases para editor:', err);
        res.status(500).json({ error: 'Error al obtener bases' });
    }
});

app.post('/api/editor/bases', validatePaintData, async (req, res) => {
    try {
        const { marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10 } = req.body;
        
        const query = `
            INSERT INTO bases (marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING *
        `;
        
        const values = [marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10];
        const result = await pool.query(query, values);
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error al agregar base:', err);
        res.status(500).json({ error: 'Error al agregar base' });
    }
});

app.put('/api/editor/bases/:id', validatePaintData, async (req, res) => {
    try {
        const { id } = req.params;
        const { marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10 } = req.body;
        
        const query = `
            UPDATE bases 
            SET marca=$1, codigo=$2, color=$3, base1=$4, base2=$5, base3=$6, base4=$7, base5=$8, base6=$9, base7=$10, base8=$11, base9=$12, base10=$13
            WHERE id=$14
            RETURNING *
        `;
        
        const values = [marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10, id];
        const result = await pool.query(query, values);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Registro no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error al actualizar base:', err);
        res.status(500).json({ error: 'Error al actualizar base' });
    }
});

app.delete('/api/editor/bases/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const checkQuery = 'SELECT * FROM bases WHERE id = $1';
        const checkResult = await pool.query(checkQuery, [id]);
        
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: 'Registro no encontrado' });
        }
        
        const deleteQuery = 'DELETE FROM bases WHERE id = $1 RETURNING *';
        const result = await pool.query(deleteQuery, [id]);
        
        res.json({ 
            message: 'Base eliminada correctamente', 
            deleted: result.rows[0] 
        });
    } catch (err) {
        console.error('Error al eliminar base:', err);
        res.status(500).json({ error: 'Error al eliminar base' });
    }
});

// Endpoints CRUD para la tabla 'cantidades'
app.get('/api/editor/cantidades', async (req, res) => {
    try {
        const query = `
            SELECT id, marca, codigo, color, 
                   base1, base2, base3, base4, base5, base6,
                   base7, base8, base9, base10
            FROM cantidades 
            ORDER BY marca, codigo
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error('Error al obtener cantidades para editor:', err);
        res.status(500).json({ 
            error: 'Error al obtener cantidades',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// Función para limpiar los datos de cantidades
function cleanCantidadesData(data) {
    const cleaned = {...data};
    
    for (let i = 1; i <= 10; i++) {
        const key = `base${i}`;
        if (cleaned[key] === '' || cleaned[key] === null || cleaned[key] === undefined) {
            cleaned[key] = null;
        } else {
            // Convertir a número si es posible
            const num = parseFloat(cleaned[key]);
            cleaned[key] = isNaN(num) ? cleaned[key] : num;
        }
    }
    
    return cleaned;
}

app.post('/api/editor/cantidades', validatePaintData, async (req, res) => {
    try {
        const cleanedData = cleanCantidadesData(req.body);
        const { marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10 } = cleanedData;
        
        const query = `
            INSERT INTO cantidades (marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING *
        `;
        
        const values = [marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10];
        const result = await pool.query(query, values);
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error al agregar cantidad:', err);
        res.status(500).json({ error: 'Error al agregar cantidad' });
    }
});

app.put('/api/editor/cantidades/:id', validatePaintData, async (req, res) => {
    try {
        const { id } = req.params;
        const cleanedData = cleanCantidadesData(req.body);
        const { marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10 } = cleanedData;
        
        const query = `
            UPDATE cantidades 
            SET marca=$1, codigo=$2, color=$3, base1=$4, base2=$5, base3=$6, base4=$7, base5=$8, base6=$9, base7=$10, base8=$11, base9=$12, base10=$13
            WHERE id=$14
            RETURNING *
        `;
        
        const values = [marca, codigo, color, base1, base2, base3, base4, base5, base6, base7, base8, base9, base10, id];
        const result = await pool.query(query, values);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Registro no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error al actualizar cantidad:', err);
        res.status(500).json({ error: 'Error al actualizar cantidad' });
    }
});

app.delete('/api/editor/cantidades/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const checkQuery = 'SELECT * FROM cantidades WHERE id = $1';
        const checkResult = await pool.query(checkQuery, [id]);
        
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: 'Registro no encontrado' });
        }
        
        const deleteQuery = 'DELETE FROM cantidades WHERE id = $1 RETURNING *';
        const result = await pool.query(deleteQuery, [id]);
        
        res.json({ 
            message: 'Cantidad eliminada correctamente', 
            deleted: result.rows[0] 
        });
    } catch (err) {
        console.error('Error al eliminar cantidad:', err);
        res.status(500).json({ error: 'Error al eliminar cantidad' });
    }
});

// Rutas para servir las páginas
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'buscadorbase.html'));
});

app.get('/editor', (req, res) => {
    res.sendFile(path.join(__dirname, 'editor.html'));
});

// Iniciar servidor
app.listen(port, () => {
  console.log(`🚀 Servidor ejecutándose en http://localhost:${port}`);
  console.log(`📊 Entorno: ${process.env.NODE_ENV || 'development'}`);
});