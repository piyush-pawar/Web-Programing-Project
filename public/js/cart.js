// Cart functionality
class CartManager {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadCartData();
    }

    bindEvents() {
        // Add to cart buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('add-to-cart-btn')) {
                e.preventDefault();
                const productId = e.target.dataset.productId;
                this.addToCart(productId);
            }
        });

        // Quantity controls
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('qty-increase')) {
                const productId = e.target.dataset.productId;
                this.updateQuantity(productId, 'increase');
            } else if (e.target.classList.contains('qty-decrease')) {
                const productId = e.target.dataset.productId;
                this.updateQuantity(productId, 'decrease');
            }
        });

        // Remove from cart
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-btn')) {
                const productId = e.target.dataset.productId;
                this.removeFromCart(productId);
            }
        });
    }

    async addToCart(productId, quantity = 1) {
        try {
            this.showLoading();
            
            const response = await fetch('/api/cart/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ productId, quantity })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showMessage('Product added to cart!', 'success');
                this.updateCartDisplay(data.cart, data.totals);
                this.updateCartCount(data.cart.length);
            } else {
                this.showMessage(data.message || 'Error adding to cart', 'error');
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            this.showMessage('Error adding to cart', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async updateQuantity(productId, action) {
        try {
            const cartItem = document.querySelector(`[data-product-id="${productId}"]`);
            const quantityDisplay = cartItem.querySelector('.quantity-display');
            let currentQuantity = parseInt(quantityDisplay.textContent);
            
            if (action === 'increase') {
                currentQuantity++;
            } else if (action === 'decrease') {
                currentQuantity--;
            }

            if (currentQuantity < 1) {
                this.removeFromCart(productId);
                return;
            }

            const response = await fetch('/api/cart/update', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ productId, quantity: currentQuantity })
            });

            const data = await response.json();
            
            if (data.success) {
                this.updateCartDisplay(data.cart, data.totals);
            } else {
                this.showMessage(data.message || 'Error updating cart', 'error');
            }
        } catch (error) {
            console.error('Error updating quantity:', error);
            this.showMessage('Error updating cart', 'error');
        }
    }

    async removeFromCart(productId) {
        try {
            const response = await fetch('/api/cart/remove', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ productId })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showMessage('Product removed from cart', 'success');
                this.updateCartDisplay(data.cart, data.totals);
                this.updateCartCount(data.cart.length);
                
                // Remove the item from DOM
                const cartItem = document.querySelector(`[data-product-id="${productId}"]`);
                if (cartItem) {
                    cartItem.remove();
                }
                
                // Check if cart is empty
                if (data.cart.length === 0) {
                    location.reload(); // Reload to show empty cart message
                }
            } else {
                this.showMessage(data.message || 'Error removing from cart', 'error');
            }
        } catch (error) {
            console.error('Error removing from cart:', error);
            this.showMessage('Error removing from cart', 'error');
        }
    }

    async loadCartData() {
        try {
            const response = await fetch('/api/cart');
            const data = await response.json();
            
            if (data.cart) {
                this.updateCartCount(data.cart.length);
            }
        } catch (error) {
            console.error('Error loading cart data:', error);
        }
    }

    updateCartDisplay(cart, totals) {
        // Update quantity displays
        cart.forEach(item => {
            const cartItem = document.querySelector(`[data-product-id="${item.id}"]`);
            if (cartItem) {
                const quantityDisplay = cartItem.querySelector('.quantity-display');
                const totalDisplay = cartItem.querySelector('.cart-item-total');
                
                if (quantityDisplay) {
                    quantityDisplay.textContent = item.quantity;
                }
                if (totalDisplay) {
                    totalDisplay.textContent = `$${(item.price * item.quantity).toFixed(2)}`;
                }
            }
        });

        // Update totals
        if (totals) {
            this.updateTotals(totals);
        }
    }

    updateTotals(totals) {
        const subtotalEl = document.getElementById('subtotal');
        const taxEl = document.getElementById('tax');
        const shippingEl = document.getElementById('shipping');
        const totalEl = document.getElementById('total');

        if (subtotalEl) subtotalEl.textContent = `$${totals.subtotal}`;
        if (taxEl) taxEl.textContent = `$${totals.tax}`;
        if (shippingEl) shippingEl.textContent = `$${totals.shipping}`;
        if (totalEl) totalEl.textContent = `$${totals.total}`;
    }

    updateCartCount(count) {
        const cartCountEl = document.getElementById('cart-count');
        if (cartCountEl) {
            cartCountEl.textContent = count;
        }
    }

    showLoading() {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.classList.remove('hidden');
        }
    }

    hideLoading() {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.classList.add('hidden');
        }
    }

    showMessage(message, type = 'info') {
        const messageEl = document.getElementById('message');
        if (messageEl) {
            messageEl.textContent = message;
            messageEl.className = `message ${type}`;
            messageEl.classList.remove('hidden');
            
            setTimeout(() => {
                messageEl.classList.add('hidden');
            }, 3000);
        }
    }
}

// Initialize cart manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new CartManager();
});
