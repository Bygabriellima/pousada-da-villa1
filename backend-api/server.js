// server.js - COMPLETO COM GERENCIAMENTO DE PÁGINAS E COMPONENTES
require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const db = mysql.createPool({
  host: process.env.DB_HOST || '200.187.69.122',
  user: process.env.DB_USER || 'davillanoronha',
  password: process.env.DB_PASSWORD || '#uLzOzT7fmky_m90',
  database: process.env.DB_NAME || 'davillanoronha_',
  port: parseInt(process.env.DB_PORT) || 33061,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

db.getConnection((err, connection) => {
  if (err) {
    console.error('❌ ERRO AO CONECTAR NO MYSQL:', err.message);
    process.exit(1);
  }
  console.log('✅ Conectado ao MySQL com sucesso!');
  connection.release();
});

const initDatabase = () => {
  // Tabela de configurações
  db.query(`
    CREATE TABLE IF NOT EXISTS site_config (
      id INT AUTO_INCREMENT PRIMARY KEY,
      meta_key VARCHAR(255) UNIQUE NOT NULL,
      meta_value TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('Erro ao criar tabela site_config:', err);
    else console.log('✅ Tabela site_config pronta');
  });

  // Tabela de galeria
  db.query(`
    CREATE TABLE IF NOT EXISTS gallery (
      id INT AUTO_INCREMENT PRIMARY KEY,
      image_url VARCHAR(500) NOT NULL,
      title VARCHAR(255),
      category VARCHAR(50) DEFAULT 'geral',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('Erro ao criar tabela gallery:', err);
    else console.log('✅ Tabela gallery pronta');
  });

  // 🆕 Tabela de páginas
  db.query(`
    CREATE TABLE IF NOT EXISTS pages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      page_key VARCHAR(100) UNIQUE NOT NULL,
      page_name VARCHAR(255) NOT NULL,
      page_path VARCHAR(255) NOT NULL,
      is_active BOOLEAN DEFAULT true,
      show_in_menu BOOLEAN DEFAULT true,
      menu_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('Erro ao criar tabela pages:', err);
    else console.log('✅ Tabela pages pronta');
  });

  // 🆕 Tabela de componentes
  db.query(`
    CREATE TABLE IF NOT EXISTS page_components (
      id INT AUTO_INCREMENT PRIMARY KEY,
      page_key VARCHAR(100) NOT NULL,
      component_key VARCHAR(100) NOT NULL,
      component_name VARCHAR(255) NOT NULL,
      is_active BOOLEAN DEFAULT true,
      display_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_component (page_key, component_key)
    )
  `, (err) => {
    if (err) console.error('Erro ao criar tabela page_components:', err);
    else console.log('✅ Tabela page_components pronta');
  });

  // Inserir configurações padrão
  const defaultConfigs = [
    ['primary_color', '#0d9488'],
    ['secondary_color', '#f9f2e7'],
    ['site_logo', '']
  ];

  defaultConfigs.forEach(([key, value]) => {
    db.query(
      'INSERT IGNORE INTO site_config (meta_key, meta_value) VALUES (?, ?)',
      [key, value],
      (err) => { if (err) console.error(`Erro ao inserir ${key}:`, err); }
    );
  });

  // 🆕 Inserir páginas padrão
  const defaultPages = [
    ['home', 'Home', '/', true, true, 1],
    ['pousada', 'A Pousada', '/a-pousada', true, true, 2],
    ['quartos', 'Quartos', '/quartos', true, true, 3],
    ['localizacao', 'Localização', '/localizacao', true, true, 4],
    ['contato', 'Contato', '/contato', true, true, 5]
  ];

  defaultPages.forEach(([key, name, path, active, menu, order]) => {
    db.query(
      'INSERT IGNORE INTO pages (page_key, page_name, page_path, is_active, show_in_menu, menu_order) VALUES (?, ?, ?, ?, ?, ?)',
      [key, name, path, active, menu, order],
      (err) => { if (err) console.error(`Erro ao inserir página ${key}:`, err); }
    );
  });

  // 🆕 Inserir componentes padrão de cada página
  const defaultComponents = [
    // HOME
    ['home', 'carousel', 'Carrossel Principal', true, 1],
    ['home', 'info_section', 'Seção de Informações', true, 2],
    
    // POUSADA
    ['pousada', 'hero_banner', 'Banner Principal', true, 1],
    ['pousada', 'description', 'Descrição da Pousada', true, 2],
    ['pousada', 'gallery', 'Galeria de Fotos', true, 3],
    ['pousada', 'features', 'Comodidades', true, 4],
    ['pousada', 'cta', 'Chamada para Ação', true, 5],
    
    // QUARTOS
    ['quartos', 'hero_banner', 'Banner Principal', true, 1],
    ['quartos', 'description', 'Descrição Geral', true, 2],
    ['quartos', 'quarto_misto', 'Card Quarto Misto', true, 3],
    ['quartos', 'quarto_casal', 'Card Quarto Casal', true, 4],
    ['quartos', 'gallery', 'Galeria de Fotos', true, 5],
    ['quartos', 'cta', 'Chamada para Ação', true, 6],
    
    // LOCALIZAÇÃO
    ['localizacao', 'hero_banner', 'Banner Principal', true, 1],
    ['localizacao', 'intro', 'Introdução', true, 2],
    ['localizacao', 'location_info', 'Informações de Localização', true, 3],
    ['localizacao', 'map', 'Mapa', true, 4],
    ['localizacao', 'arredores_gallery', 'Galeria dos Arredores', true, 5],
    ['localizacao', 'transportation', 'Como Chegar', true, 6],
    
    // CONTATO
    ['contato', 'hero_section', 'Seção Hero', true, 1],
    ['contato', 'contact_cards', 'Cards de Contato', true, 2],
    ['contato', 'additional_info', 'Informações Adicionais', true, 3],
    ['contato', 'tips_section', 'Dicas para Visita', true, 4],
    ['contato', 'cta_section', 'Chamada para Ação', true, 5]
  ];

  defaultComponents.forEach(([page, compKey, compName, active, order]) => {
    db.query(
      'INSERT IGNORE INTO page_components (page_key, component_key, component_name, is_active, display_order) VALUES (?, ?, ?, ?, ?)',
      [page, compKey, compName, active, order],
      (err) => { if (err) console.error(`Erro ao inserir componente ${compKey}:`, err); }
    );
  });
};

initDatabase();

// --- LOGIN ---
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'admin123') {
    res.json({ token: 'demo-token-123', success: true, message: 'Login realizado!' });
  } else {
    res.status(401).json({ success: false, message: 'Credenciais inválidas' });
  }
});

// --- CONFIGURAÇÃO ---
app.get('/api/config', (req, res) => {
  db.query('SELECT * FROM site_config', (err, results) => {
    if (err) {
      console.error('❌ ERRO AO BUSCAR CONFIGURAÇÕES:', err);
      return res.status(500).json({ error: 'Erro ao buscar configurações' });
    }
    const config = {};
    results.forEach(row => { config[row.meta_key] = row.meta_value; });
    res.json(config);
  });
});

app.post('/api/config', (req, res) => {
  const updates = req.body;
  console.log('📝 Atualizando configurações:', Object.keys(updates).length, 'chaves');
  
  const promises = Object.keys(updates).map(key => {
    return db.promise().query(
      `INSERT INTO site_config (meta_key, meta_value) 
       VALUES (?, ?) 
       ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)`,
      [key, updates[key]]
    );
  });

  Promise.all(promises)
    .then(() => res.json({ success: true, message: 'Configurações salvas!' }))
    .catch(err => res.status(500).json({ error: err.message }));
});

app.post('/api/config/delete', (req, res) => {
  const { key } = req.body;
  if (!key) {
    return res.status(400).json({ error: 'Chave não fornecida' });
  }
  
  db.query('DELETE FROM site_config WHERE meta_key = ?', [key], (err, result) => {
    if (err) {
      console.error('Erro ao deletar chave:', err);
      return res.status(500).json({ error: 'Erro ao deletar configuração' });
    }
    res.json({ success: true, message: 'Configuração removida!' });
  });
});

app.post('/api/config/reset', async (req, res) => {
  console.log('🔄 Resetando configurações para valores padrão...');
  
  const defaultConfigs = {
    // Cores Principais
    'primary_color': '#0d9488',
    'secondary_color': '#f9f2e7',
    'accent_color': '#daa520',
    'text_color': '#333333',
    'text_light': '#666666',
    'background_color': '#f5f0e4',
    'white_color': '#ffffff',
    
    // Header
    'header_bg_color': '#0d9488',
    'header_text_color': '#ffffff',
    'header_hover_color': '#f1c40f',
    'header_shadow': '0 2px 5px rgba(0,0,0,0.2)',
    
    // Footer
    'footer_bg_color': '#00857c',
    'footer_text_color': '#ffffff',
    'footer_link_hover': '#f1c40f',
    
    // Botões
    'button_primary_bg': '#0d9488',
    'button_primary_text': '#ffffff',
    'button_primary_hover_bg': '#0f766e',
    'button_secondary_bg': '#f9f2e7',
    'button_secondary_text': '#333333',
    'button_border_radius': '4px',
    
    // Carousel
    'carousel_overlay_opacity': '0.7',
    'carousel_title_size': '3.5rem',
    'carousel_subtitle_color': '#daa520',
    'carousel_button_border_color': '#daa520',
    
    // Cards
    'card_bg_color': '#ffffff',
    'card_border_radius': '12px',
    'card_shadow': '0 10px 30px rgba(0,0,0,0.08)',
    'card_hover_shadow': '0 20px 40px rgba(0,0,0,0.15)',
    'card_title_color': '#138676',
    'card_hover_transform': 'translateY(-10px)',
    
    // Tipografia
    'font_primary': "'Montserrat', sans-serif",
    'font_secondary': "'Playfair Display', serif",
    'heading_weight': '700',
    'body_weight': '400',
    
    // Logo
    'site_logo': '',
    'logo_width': '200px',
    'logo_mobile_width': '160px',
    
    // Info Section
    'info_section_bg': '#f8f9fa',
    'info_card_hover_transform': 'translateY(-10px)',
    
    // Contact Page
    'contact_hero_gradient_start': '#0d9488',
    'contact_hero_gradient_end': '#14b8a6',
    'contact_card_active_border': '#000000'
  };

  try {
    const promises = Object.keys(defaultConfigs).map(key => {
      return db.promise().query(
        `INSERT INTO site_config (meta_key, meta_value) 
         VALUES (?, ?) 
         ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)`,
        [key, defaultConfigs[key]]
      );
    });

    await Promise.all(promises);
    
    console.log('✅ Configurações resetadas com sucesso!');
    res.json({ 
      success: true, 
      message: 'Configurações restauradas para os valores padrão!' 
    });
  } catch (err) {
    console.error('❌ Erro ao resetar configurações:', err);
    res.status(500).json({ 
      error: 'Erro ao restaurar configurações',
      details: err.message 
    });
  }
});

// 🆕 --- PÁGINAS ---
app.get('/api/pages', (req, res) => {
  db.query('SELECT * FROM pages ORDER BY menu_order', (err, results) => {
    if (err) {
      console.error('❌ Erro ao buscar páginas:', err);
      return res.status(500).json({ error: 'Erro ao buscar páginas' });
    }
    res.json(results);
  });
});

app.get('/api/pages/active', (req, res) => {
  db.query('SELECT * FROM pages WHERE is_active = true ORDER BY menu_order', (err, results) => {
    if (err) {
      console.error('❌ Erro ao buscar páginas ativas:', err);
      return res.status(500).json({ error: 'Erro ao buscar páginas' });
    }
    res.json(results);
  });
});

app.put('/api/pages/:id', (req, res) => {
  const { id } = req.params;
  const { is_active, show_in_menu, menu_order } = req.body;
  
  db.query(
    'UPDATE pages SET is_active = ?, show_in_menu = ?, menu_order = ? WHERE id = ?',
    [is_active, show_in_menu, menu_order, id],
    (err, result) => {
      if (err) {
        console.error('❌ Erro ao atualizar página:', err);
        return res.status(500).json({ error: 'Erro ao atualizar página' });
      }
      res.json({ success: true, message: 'Página atualizada!' });
    }
  );
});

// 🆕 --- COMPONENTES ---
app.get('/api/components', (req, res) => {
  db.query('SELECT * FROM page_components ORDER BY page_key, display_order', (err, results) => {
    if (err) {
      console.error('❌ Erro ao buscar componentes:', err);
      return res.status(500).json({ error: 'Erro ao buscar componentes' });
    }
    res.json(results);
  });
});

app.get('/api/components/:pageKey', (req, res) => {
  const { pageKey } = req.params;
  db.query(
    'SELECT * FROM page_components WHERE page_key = ? ORDER BY display_order',
    [pageKey],
    (err, results) => {
      if (err) {
        console.error('❌ Erro ao buscar componentes:', err);
        return res.status(500).json({ error: 'Erro ao buscar componentes' });
      }
      res.json(results);
    }
  );
});

app.get('/api/components/:pageKey/active', (req, res) => {
  const { pageKey } = req.params;
  db.query(
    'SELECT * FROM page_components WHERE page_key = ? AND is_active = true ORDER BY display_order',
    [pageKey],
    (err, results) => {
      if (err) {
        console.error('❌ Erro ao buscar componentes ativos:', err);
        return res.status(500).json({ error: 'Erro ao buscar componentes' });
      }
      
      const activeComponents = {};
      results.forEach(comp => {
        activeComponents[comp.component_key] = true;
      });
      
      res.json(activeComponents);
    }
  );
});

app.put('/api/components/:id', (req, res) => {
  const { id } = req.params;
  const { is_active, display_order } = req.body;
  
  db.query(
    'UPDATE page_components SET is_active = ?, display_order = ? WHERE id = ?',
    [is_active, display_order, id],
    (err, result) => {
      if (err) {
        console.error('❌ Erro ao atualizar componente:', err);
        return res.status(500).json({ error: 'Erro ao atualizar componente' });
      }
      res.json({ success: true, message: 'Componente atualizado!' });
    }
  );
});

app.post('/api/components/batch-update', (req, res) => {
  const { updates } = req.body; // Array de { id, is_active, display_order }
  
  if (!updates || !Array.isArray(updates)) {
    return res.status(400).json({ error: 'Dados inválidos' });
  }
  
  const promises = updates.map(update => {
    return db.promise().query(
      'UPDATE page_components SET is_active = ?, display_order = ? WHERE id = ?',
      [update.is_active, update.display_order, update.id]
    );
  });
  
  Promise.all(promises)
    .then(() => res.json({ success: true, message: 'Componentes atualizados!' }))
    .catch(err => {
      console.error('❌ Erro ao atualizar componentes:', err);
      res.status(500).json({ error: 'Erro ao atualizar componentes' });
    });
});

// --- UPLOAD ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|svg|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Apenas imagens são permitidas!'));
    }
  }
});

app.post('/api/upload', upload.single('photo'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Nenhum arquivo enviado' });
  }
  
  const imageUrl = `/uploads/${req.file.filename}`;
  const title = req.body.title || 'Sem título';
  
  console.log('📸 Upload recebido:', { imageUrl, title });
  
  if (title === 'Site Logo') {
    try {
      await db.promise().query(
        `INSERT INTO site_config (meta_key, meta_value) 
         VALUES ('site_logo', ?) 
         ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)`,
        [imageUrl]
      );
      console.log('✅ Logo salva!');
      return res.json({ success: true, url: imageUrl });
    } catch (err) {
      console.error('❌ Erro ao salvar logo:', err);
      return res.status(500).json({ error: 'Erro ao salvar logo' });
    }
  }
  
  res.json({ success: true, url: imageUrl });
});

app.post('/api/upload-gallery', upload.single('photo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Nenhum arquivo enviado' });
  }
  
  const imageUrl = `/uploads/${req.file.filename}`;
  const title = req.body.title || 'Sem título';
  const category = req.body.category || 'geral';
  
  db.query(
    'INSERT INTO gallery (image_url, title, category) VALUES (?, ?, ?)', 
    [imageUrl, title, category], 
    (err, result) => {
      if (err) {
        console.error('❌ Erro ao salvar:', err);
        return res.status(500).json({ error: 'Erro ao salvar imagem' });
      }
      res.json({ success: true, url: imageUrl, id: result.insertId });
    }
  );
});

app.get('/api/gallery', (req, res) => {
  db.query('SELECT * FROM gallery ORDER BY id DESC', (err, results) => {
    if (err) {
      console.error('❌ Erro ao buscar galeria:', err);
      return res.status(500).json({ error: 'Erro ao buscar imagens' });
    }
    res.json(results);
  });
});

app.delete('/api/gallery/:id', (req, res) => {
  const { id } = req.params;
  
  db.query('SELECT image_url FROM gallery WHERE id = ?', [id], (err, results) => {
    if (err || results.length === 0) {
      return res.status(404).json({ error: 'Imagem não encontrada' });
    }
    
    const imagePath = '.' + results[0].image_url;
    
    db.query('DELETE FROM gallery WHERE id = ?', [id], (err) => {
      if (err) return res.status(500).json({ error: 'Erro ao deletar' });
      
      if (fs.existsSync(imagePath)) {
        fs.unlink(imagePath, (err) => {
          if (err) console.error('Erro ao deletar arquivo:', err);
        });
      }
      
      res.json({ success: true, message: 'Imagem deletada!' });
    });
  });
});

app.put('/api/gallery/:id', (req, res) => {
  const { id } = req.params;
  const { title } = req.body;
  
  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'A descrição não pode estar vazia' });
  }
  
  console.log(`📝 Atualizando descrição da foto ID ${id}:`, title);
  
  db.query(
    'UPDATE gallery SET title = ? WHERE id = ?',
    [title.trim(), id],
    (err, result) => {
      if (err) {
        console.error('❌ Erro ao atualizar descrição:', err);
        return res.status(500).json({ error: 'Erro ao atualizar descrição' });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Foto não encontrada' });
      }
      
      console.log('✅ Descrição atualizada com sucesso!');
      res.json({ success: true, message: 'Descrição atualizada com sucesso!' });
    }
  );
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Arquivo muito grande! Max: 10MB' });
    }
    return res.status(400).json({ error: error.message });
  }
  
  if (error) {
    return res.status(400).json({ error: error.message });
  }
  
  next();
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log('\n' + '='.repeat(50));
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📊 Banco: ${process.env.DB_NAME}`);
  console.log(`📁 Uploads: ./uploads`);
  console.log('='.repeat(50) + '\n');
});