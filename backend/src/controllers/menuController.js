const db = require('../config/db');

// GET /api/menu
const getAllMenu = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM menu_items');

    const data = rows.map(item => ({
      id: String(item.id),
      name: item.name,
      description: item.description,
      price: Number(item.price),
      imagePath: item.image_path,
      rating: item.rating,
      isFavorite: !!item.is_favorite_default,
    }));

    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    console.error('getAllMenu error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
    });
  }
};

// GET /api/menu/:id
const getMenuById = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query('SELECT * FROM menu_items WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Menu tidak ditemukan',
      });
    }

    const item = rows[0];

    return res.json({
      success: true,
      data: {
        id: String(item.id),
        name: item.name,
        description: item.description,
        price: Number(item.price),
        imagePath: item.image_path,
        rating: item.rating,
        isFavorite: !!item.is_favorite_default,
      },
    });
  } catch (err) {
    console.error('getMenuById error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
    });
  }
};

module.exports = {
  getAllMenu,
  getMenuById,
};
