const db = require('../config/db');

// Get All Inventory Items (with filters, search)
exports.getAllInventory = async (req, res) => {
  const { search, status, assigned } = req.query;

  try {
    let query = `
      SELECT i.*, e.name as assigned_name, inv.name as verified_name,
             iv.invoice_number, iv.buyer, iv.seller, iv.amount, iv.bill_receipt
      FROM inventory i
      LEFT JOIN employees e ON i.assigned_to = e.employee_id
      LEFT JOIN employees inv ON i.verified_by = inv.employee_id
      LEFT JOIN invoices iv ON i.id = iv.inventory_id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ' AND (i.product_name LIKE ? OR i.storage_location LIKE ? OR iv.invoice_number LIKE ?)';
      const searchVal = `%${search}%`;
      params.push(searchVal, searchVal, searchVal);
    }

    if (status) {
      query += ' AND i.status = ?';
      params.push(status);
    }

    if (assigned === 'true') {
      query += ' AND i.assigned_to IS NOT NULL';
    } else if (assigned === 'false') {
      query += ' AND i.assigned_to IS NULL';
    }

    query += ' ORDER BY i.created_at DESC';
    const [rows] = await db.query(query, params);

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching inventory:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch inventory.' });
  }
};

// Add Inventory Item & Invoice
exports.addInventoryItem = async (req, res) => {
  const {
    product_name,
    stock_quantity,
    storage_location,
    product_price,
    invoice_number,
    buyer,
    seller,
    estimated_delivery,
    assigned_to
  } = req.body;

  if (!product_name || !stock_quantity || !storage_location || !product_price) {
    return res.status(400).json({ success: false, message: 'Product Name, Stock, Location, and Price are required.' });
  }

  const receiptPath = req.file ? `/uploads/receipts/${req.file.filename}` : '/uploads/receipts/bill_default.pdf';

  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    // 1. Insert into inventory
    const [invResult] = await connection.query(
      `INSERT INTO inventory 
       (product_name, stock_quantity, storage_location, product_price, assigned_to, status, estimated_delivery) 
       VALUES (?, ?, ?, ?, ?, 'Pending', ?)`,
      [
        product_name,
        parseInt(stock_quantity),
        storage_location,
        parseFloat(product_price),
        assigned_to || null,
        estimated_delivery || null
      ]
    );

    const inventoryId = invResult.insertId;

    // 2. Insert into invoices if invoice details provided
    if (invoice_number && buyer && seller) {
      const invoiceAmt = parseFloat(product_price) * parseInt(stock_quantity);
      await connection.query(
        `INSERT INTO invoices (invoice_number, inventory_id, bill_receipt, buyer, seller, amount) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [invoice_number, inventoryId, receiptPath, buyer, seller, invoiceAmt]
      );
    }

    // Add activity log notification
    await connection.query(
      'INSERT INTO notifications (employee_id, title, message) VALUES (?, ?, ?)',
      [null, 'Inventory Item Added', `New inventory item: ${product_name} has been added to warehouse ${storage_location}.`]
    );

    await connection.commit();
    connection.release();

    return res.status(201).json({ success: true, message: 'Inventory product and invoice registered successfully.' });
  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error('Error adding inventory item:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// Edit Inventory Item
exports.editInventoryItem = async (req, res) => {
  const { id } = req.params;
  const {
    product_name,
    stock_quantity,
    storage_location,
    product_price,
    assigned_to,
    status,
    estimated_delivery
  } = req.body;

  try {
    // Check item exists
    const [rows] = await db.query('SELECT * FROM inventory WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Inventory item not found.' });
    }

    const item = rows[0];

    await db.query(
      `UPDATE inventory SET 
        product_name = ?, 
        stock_quantity = ?, 
        storage_location = ?, 
        product_price = ?, 
        assigned_to = ?, 
        status = ?, 
        estimated_delivery = ?
       WHERE id = ?`,
      [
        product_name || item.product_name,
        stock_quantity !== undefined ? parseInt(stock_quantity) : item.stock_quantity,
        storage_location || item.storage_location,
        product_price !== undefined ? parseFloat(product_price) : item.product_price,
        assigned_to !== undefined ? (assigned_to || null) : item.assigned_to,
        status || item.status,
        estimated_delivery !== undefined ? (estimated_delivery || null) : item.estimated_delivery,
        id
      ]
    );

    return res.status(200).json({ success: true, message: 'Inventory product updated successfully.' });
  } catch (error) {
    console.error('Error editing inventory item:', error);
    return res.status(500).json({ success: false, message: 'Failed to update inventory.' });
  }
};

// Verify Inventory Product (Admin/HR Verification)
exports.verifyInventoryItem = async (req, res) => {
  const { id } = req.params;
  const verifierId = req.user.employee_id;

  try {
    const [rows] = await db.query('SELECT * FROM inventory WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Inventory item not found.' });
    }

    await db.query(
      'UPDATE inventory SET status = "Verified", verified_by = ? WHERE id = ?',
      [verifierId || null, id]
    );

    return res.status(200).json({ success: true, message: 'Product delivery status verified successfully.' });
  } catch (error) {
    console.error('Error verifying inventory item:', error);
    return res.status(500).json({ success: false, message: 'Verification failed.' });
  }
};

// Delete Inventory Item
exports.deleteInventoryItem = async (req, res) => {
  const { id } = req.params;

  try {
    // Delete invoice references first (DB cascades or handles via set null, let's clean manually for safety)
    await db.query('DELETE FROM invoices WHERE inventory_id = ?', [id]);
    const [result] = await db.query('DELETE FROM inventory WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Inventory item not found.' });
    }

    return res.status(200).json({ success: true, message: 'Inventory item deleted.' });
  } catch (error) {
    console.error('Error deleting inventory item:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete inventory product.' });
  }
};
