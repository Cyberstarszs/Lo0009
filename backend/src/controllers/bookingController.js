
const db = require('../config/db');

const createBooking = async (req, res) => {
  const { tableNumber, guestCount, bookingDateTime, paymentMethod, items } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Items tidak boleh kosong' });
  }

  const conn = await db.getConnection(); // jika pakai pool
  try {
    await conn.beginTransaction();

    // cari atau pastikan meja
    const [tableRows] = await conn.query('SELECT id FROM tables WHERE table_number = ?', [tableNumber]);
    if (tableRows.length === 0) {
      // bisa juga lempar error kalau meja wajib terdaftar
      return res.status(400).json({ success: false, message: 'Meja tidak ditemukan' });
    }
    const tableId = tableRows[0].id;

    // hitung total harga berdasarkan menu_items
    const menuIds = items.map(i => i.menuItemId);
    const [menuRows] = await conn.query(
      `SELECT id, price FROM menu_items WHERE id IN (${menuIds.map(() => '?').join(',')})`,
      menuIds
    );

    const priceMap = {};
    menuRows.forEach(m => { priceMap[m.id] = Number(m.price); });

    let totalPrice = 0;
    items.forEach(i => {
      const price = priceMap[i.menuItemId] || 0;
      totalPrice += price * i.quantity;
    });

    // insert ke bookings
    const [bookingResult] = await conn.query(
      `INSERT INTO bookings
        (user_id, table_id, booking_datetime, guest_count, total_price, payment_method, status)
       VALUES (?, ?, ?, ?, ?, ?, 'Berhasil')`,
      [req.user.id, tableId, bookingDateTime, guestCount, totalPrice, paymentMethod]
    );

    const bookingId = bookingResult.insertId;

    // insert booking_items
    const bookingItemValues = items.map(i => [
      bookingId,
      i.menuItemId,
      i.quantity,
      priceMap[i.menuItemId] || 0,
    ]);

    await conn.query(
      'INSERT INTO booking_items (booking_id, menu_item_id, quantity, price) VALUES ?',
      [bookingItemValues]
    );

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: 'Booking berhasil',
      data: {
        id: String(bookingId),
        dateTime: bookingDateTime,
        tableNumber,
        guestCount,
        totalPrice,
        paymentMethod,
        status: 'Berhasil',
      },
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  } finally {
    conn.release();
  }
};

const getMyBookings = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT b.*, t.table_number
       FROM bookings b
       LEFT JOIN tables t ON b.table_id = t.id
       WHERE b.user_id = ?
       ORDER BY b.booking_datetime DESC`,
      [req.user.id]
    );

    const data = rows.map(b => ({
      id: String(b.id),
      dateTime: b.booking_datetime.toISOString(),
      tableNumber: b.table_number,
      guestCount: b.guest_count,
      totalPrice: Number(b.total_price),
      paymentMethod: b.payment_method,
      status: b.status,
    }));

    return res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
};

const getBookingDetail = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(
      `SELECT b.*, t.table_number
       FROM bookings b
       LEFT JOIN tables t ON b.table_id = t.id
       WHERE b.id = ? AND b.user_id = ?`,
      [id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
    }
    const b = rows[0];

    const [items] = await db.query(
      `SELECT bi.*, m.name, m.image_path
       FROM booking_items bi
       JOIN menu_items m ON bi.menu_item_id = m.id
       WHERE bi.booking_id = ?`,
      [id]
    );

    const itemsMapped = items.map(i => ({
      id: String(i.id),
      menuItemId: String(i.menu_item_id),
      name: i.name,
      imagePath: i.image_path,
      quantity: i.quantity,
      price: Number(i.price),
    }));

    return res.json({
      success: true,
      data: {
        id: String(b.id),
        dateTime: b.booking_datetime.toISOString(),
        tableNumber: b.table_number,
        guestCount: b.guest_count,
        totalPrice: Number(b.total_price),
        paymentMethod: b.payment_method,
        status: b.status,
        items: itemsMapped,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingDetail,
};
