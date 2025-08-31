

const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const path = require('path');
const app = express();

app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json()); 
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('views', path.join(__dirname, 'views'));

app.use(session({
    secret: 'exoticfoodsecret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } 
}));

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 's@y my n@me',
    database: 'exotic_food_store',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

function calculateCartTotal(cart) {
    if (!cart || cart.length === 0) return { subtotal: 0, tax: 0, shipping: 0, total: 0 };
    
    const subtotal = cart.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
    const tax = subtotal * 0.08; // 8% tax
    const shipping = subtotal >= 50 ? 0 : 5.99; // Free shipping over $50
    const total = subtotal + tax + shipping;
    
    return {
        subtotal: subtotal.toFixed(2),
        tax: tax.toFixed(2),
        shipping: shipping.toFixed(2),
        total: total.toFixed(2)
    };
}

function isAuthenticated(req, res, next) {
    if (req.session.user) return next();
    res.redirect('/login');
}

function isAdmin(req, res, next) {
    if (req.session.user && req.session.user.is_admin) return next();
    res.redirect('/');
}


// Home page
app.get('/', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products ORDER BY id ASC');
        res.render('index', { 
            products, 
            user: req.session.user,
            cartCount: req.session.cart ? req.session.cart.length : 0
        });
    } catch (error) {
        console.error('Error loading home page:', error);
        res.status(500).send('Error loading products');
    }
});

// Product detail page
app.get('/product/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        if (!rows.length) return res.redirect('/');
        
        res.render('product', { 
            product: rows[0], 
            user: req.session.user,
            cartCount: req.session.cart ? req.session.cart.length : 0
        });
    } catch (error) {
        console.error('Error loading product:', error);
        res.redirect('/');
    }
});

// Cart page
app.get('/cart', (req, res) => {
    const cart = req.session.cart || [];
    const totals = calculateCartTotal(cart);
    
    res.render('cart', { 
        cart, 
        totals,
        user: req.session.user,
        cartCount: cart.length
    });
});

// Checkout page
app.get('/checkout', isAuthenticated, (req, res) => {
    const cart = req.session.cart || [];
    if (cart.length === 0) return res.redirect('/cart');
    
    const totals = calculateCartTotal(cart);
    
    res.render('checkout', { 
        cart, 
        totals,
        user: req.session.user,
        cartCount: cart.length
    });
});

//orders page
app.get('/orders', isAuthenticated, async (req, res) => {
    try {
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
            [req.session.user.id]
        );
        res.render('orders', { orders, user: req.session.user, cartCount: req.session.cart ? req.session.cart.length : 0 });
    } catch (error) {
        console.error('Error loading orders:', error);
        res.status(500).send('Error loading order history');
    }
});

// Order confirmation page
app.get('/order-confirmation/:orderId', isAuthenticated, async (req, res) => {
    try {
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE id = ? AND user_id = ?', 
            [req.params.orderId, req.session.user.id]
        );
        
        if (!orders.length) return res.redirect('/');
        
        res.render('order-confirmation', { 
            order: orders[0], 
            user: req.session.user,
            cartCount: 0
        });
    } catch (error) {
        console.error('Error loading order confirmation:', error);
        res.redirect('/');
    }
});

// User authentication pages
app.get('/login', (req, res) => {
    res.render('login', { 
        user: req.session.user,
        cartCount: req.session.cart ? req.session.cart.length : 0
    });
});

app.get('/register', (req, res) => {
    res.render('register', { 
        user: req.session.user,
        cartCount: req.session.cart ? req.session.cart.length : 0
    });
});

// Admin pages
app.get('/admin', isAdmin, async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products ORDER BY id ASC');
        const [orders] = await db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 20');
        
        res.render('admin', { 
            products, 
            orders,
            user: req.session.user,
            cartCount: req.session.cart ? req.session.cart.length : 0
        });
    } catch (error) {
        console.error('Error loading admin page:', error);
        res.status(500).send('Error loading admin page');
    }
});

app.get('/admin/add', isAdmin, (req, res) => {
    res.render('add_product', { 
        user: req.session.user,
        cartCount: req.session.cart ? req.session.cart.length : 0
    });
});


app.get('/api/cart', (req, res) => {
    const cart = req.session.cart || [];
    const totals = calculateCartTotal(cart);
    res.json({ cart, totals });
});

app.post('/api/cart/add', async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;
        const [products] = await db.query('SELECT * FROM products WHERE id = ?', [productId]);
        
        if (!products.length) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        
        const product = products[0];
        
        if (!req.session.cart) req.session.cart = [];
        
        const existingIndex = req.session.cart.findIndex(item => item.id == productId);
        
        if (existingIndex !== -1) {
            req.session.cart[existingIndex].quantity += parseInt(quantity);
        } else {
            // Add new item
            req.session.cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                quantity: parseInt(quantity)
            });
        }
        
        const totals = calculateCartTotal(req.session.cart);
        res.json({ 
            success: true, 
            message: 'Product added to cart',
            cart: req.session.cart,
            totals
        });
    } catch (error) {
        console.error('Error adding to cart:', error);
        res.status(500).json({ success: false, message: 'Error adding to cart' });
    }
});

app.post('/api/cart/update', (req, res) => {
    try {
        const { productId, quantity } = req.body;
        
        if (!req.session.cart) {
            return res.status(400).json({ success: false, message: 'Cart is empty' });
        }
        
        const itemIndex = req.session.cart.findIndex(item => item.id == productId);
        
        if (itemIndex === -1) {
            return res.status(404).json({ success: false, message: 'Product not found in cart' });
        }
        
        if (quantity <= 0) {
            req.session.cart.splice(itemIndex, 1);
        } else {
            req.session.cart[itemIndex].quantity = parseInt(quantity);
        }
        
        const totals = calculateCartTotal(req.session.cart);
        res.json({ 
            success: true, 
            cart: req.session.cart,
            totals
        });
    } catch (error) {
        console.error('Error updating cart:', error);
        res.status(500).json({ success: false, message: 'Error updating cart' });
    }
});

app.post('/api/cart/remove', (req, res) => {
    try {
        const { productId } = req.body;
        
        if (!req.session.cart) {
            return res.status(400).json({ success: false, message: 'Cart is empty' });
        }
        
        req.session.cart = req.session.cart.filter(item => item.id != productId);
        
        const totals = calculateCartTotal(req.session.cart);
        res.json({ 
            success: true, 
            message: 'Product removed from cart',
            cart: req.session.cart,
            totals
        });
    } catch (error) {
        console.error('Error removing from cart:', error);
        res.status(500).json({ success: false, message: 'Error removing from cart' });
    }
});

app.post('/api/checkout', isAuthenticated, async (req, res) => {
    try {
        const { shippingAddress, paymentMethod, cardDetails } = req.body;
        const cart = req.session.cart || [];
        
        if (cart.length === 0) {
            return res.status(400).json({ success: false, message: 'Cart is empty' });
        }
        
        const totals = calculateCartTotal(cart);
        
        const [orderResult] = await db.query(
            'INSERT INTO orders (user_id, total_amount, shipping_address, payment_method, status) VALUES (?, ?, ?, ?, ?)',
            [req.session.user.id, totals.total, JSON.stringify(shippingAddress), paymentMethod, 'pending']
        );
        
        const orderId = orderResult.insertId;
        
        for (const item of cart) {
            await db.query(
                'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
                [orderId, item.id, item.quantity, item.price]
            );
        }
        
        req.session.cart = [];
        
        res.json({ 
            success: true, 
            message: 'Order placed successfully',
            orderId: orderId
        });
    } catch (error) {
        console.error('Error processing checkout:', error);
        res.status(500).json({ success: false, message: 'Error processing order' });
    }
});


app.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        const hash = await bcrypt.hash(password, 10);
        
        await db.query('INSERT INTO users (username, password) VALUES (?, ?)', [username, hash]);
        res.redirect('/login');
    } catch (error) {
        console.error('Registration error:', error);
        res.send('Username already exists or registration failed.');
    }
});

app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        
        if (!rows.length) return res.send('Invalid credentials.');
        
        const valid = await bcrypt.compare(password, rows[0].password);
        if (!valid) return res.send('Invalid credentials.');
        
        req.session.user = { 
            id: rows[0].id, 
            username: rows[0].username, 
            is_admin: rows[0].is_admin 
        };
        
        res.redirect('/');
    } catch (error) {
        console.error('Login error:', error);
        res.send('Login failed.');
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/'));
});

app.post('/admin/add', isAdmin, async (req, res) => {
    try {
        const { name, image, price, details } = req.body;
        await db.query(
            'INSERT INTO products (name, image, price, details) VALUES (?, ?, ?, ?)', 
            [name, image, price, details]
        );
        res.redirect('/admin');
    } catch (error) {
        console.error('Error adding product:', error);
        res.redirect('/admin');
    }
});

app.post('/admin/delete/:id', isAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
        res.redirect('/admin');
    } catch (error) {
        console.error('Error deleting product:', error);
        res.redirect('/admin');
    }
});


app.post('/cart/add/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        if (!rows.length) return res.redirect('/');
        
        if (!req.session.cart) req.session.cart = [];
        
        const existingIndex = req.session.cart.findIndex(item => item.id == req.params.id);
        
        if (existingIndex !== -1) {
            req.session.cart[existingIndex].quantity += 1;
        } else {
            req.session.cart.push({
                id: rows[0].id,
                name: rows[0].name,
                price: rows[0].price,
                image: rows[0].image,
                quantity: 1
            });
        }
        
        res.redirect('/cart');
    } catch (error) {
        console.error('Error adding to cart:', error);
        res.redirect('/');
    }
});

app.post('/cart/remove/:id', (req, res) => {
    if (!req.session.cart) return res.redirect('/cart');
    req.session.cart = req.session.cart.filter(item => item.id != req.params.id);
    res.redirect('/cart');
});

app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
    console.log('Make sure your MySQL server is running and database is set up');
});
