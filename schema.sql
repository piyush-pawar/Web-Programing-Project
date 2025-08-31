DROP DATABASE IF EXISTS exoitc_food_store;

CREATE DATABASE IF NOT EXISTS exotic_food_store;
USE exotic_food_store;


CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    image VARCHAR(255) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    details TEXT NOT NULL,
    stock_quantity INT DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    shipping_address JSON NOT NULL,
    contact_info JSON NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    special_instructions TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_orders (user_id),
    INDEX idx_order_status (status),
    INDEX idx_order_date (created_at)
);

CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_order_items (order_id),
    INDEX idx_product_orders (product_id)
);

INSERT IGNORE INTO users (username, password, is_admin) VALUES 
('admin', '$2a$12$4DfrTQlbnOcEihKwR5Ka7eUSZGOHGg2gUHcKsCkhT6sTfZkMJ4k9u', 1);

INSERT IGNORE INTO products (id, name, image, price, details) VALUES
(1, 'Durian Delight', 'durian.jpg', 19.99,
 'Durian Delight is known as the "King of Fruits" in Southeast Asia. Its creamy, custard-like flesh offers a unique blend of sweet and savory flavors, with a bold aroma that adventurous food lovers cherish. Perfect for those seeking a truly exotic taste experience. Rich in vitamins and minerals, this premium durian is carefully selected for optimal ripeness and flavor.'),
(2, 'Dragon Fruit Bliss', 'dragonfruit.jpg', 7.99,
 'Dragon Fruit Bliss features vibrant pink skin and speckled white flesh. This tropical fruit is mildly sweet, refreshingly juicy, and packed with antioxidants. Its striking appearance makes it a showstopper in fruit salads and smoothies. Low in calories but high in vitamin C, iron, and magnesium, making it a healthy and delicious choice.'),
(3, 'Rambutan Royale', 'rambutan.jpg', 8.99,
 'Rambutan Royale is a juicy, translucent fruit encased in a hairy red shell. Its flavor is reminiscent of lychee, with a delicate sweetness and floral notes. Enjoy it fresh for a burst of tropical refreshment. Native to Southeast Asia, this exotic fruit is rich in vitamin C and provides a unique texture and taste experience.'),
(4, 'Mangosteen Magic', 'mangosteen.jpg', 14.99,
 'Mangosteen Magic is often called the "Queen of Fruits." Its thick purple rind hides segments of snow-white, juicy flesh with a perfect balance of sweet and tangy flavors. Revered for its delicate taste and health benefits. Known for its anti-inflammatory properties and high antioxidant content, this premium fruit is a true delicacy.'),
(5, 'Jackfruit Jumbo', 'jackfruit.jpg', 12.99,
 'Jackfruit Jumbo is the worlds largest tree-borne fruit, with golden pods that are sweet, fragrant, and versatile. Enjoy it raw for a tropical treat or cooked as a plant-based meat alternative in savory dishes. High in vitamin A, vitamin C, and dietary fiber, jackfruit is both nutritious and sustainable.'),
(6, 'Salak Sensation', 'salak.jpg', 9.99,
 'Salak Sensation, or "snake fruit," is named for its reddish-brown scaly skin. Inside, you ll find crisp, tangy-sweet flesh with a hint of nuttiness. A favorite snack in Indonesia, its both unique and delicious. Rich in potassium and dietary fiber, this exotic fruit offers a distinctive taste and crunchy texture.');
 
 
 
 select * from users;