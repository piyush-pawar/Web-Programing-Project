// Checkout functionality
class CheckoutManager {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupPaymentMethodToggle();
    }

    bindEvents() {
        const checkoutForm = document.getElementById('checkout-form');
        if (checkoutForm) {
            checkoutForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.processCheckout();
            });
        }
    }

    setupPaymentMethodToggle() {
        const paymentMethods = document.querySelectorAll('input[name="paymentMethod"]');
        const creditCardDetails = document.getElementById('credit-card-details');

        paymentMethods.forEach(method => {
            method.addEventListener('change', () => {
                if (method.value === 'credit') {
                    creditCardDetails.style.display = 'block';
                } else {
                    creditCardDetails.style.display = 'none';
                }
            });
        });
    }

    async processCheckout() {
        try {
            this.showLoading();
            
            const formData = new FormData(document.getElementById('checkout-form'));
            const checkoutData = {
                shippingAddress: {
                    fullName: formData.get('fullName'),
                    address: formData.get('address'),
                    city: formData.get('city'),
                    zipCode: formData.get('zipCode'),
                    phone: formData.get('phone')
                },
                paymentMethod: formData.get('paymentMethod'),
                cardDetails: {
                    cardNumber: formData.get('cardNumber'),
                    expiryDate: formData.get('expiryDate'),
                    cvv: formData.get('cvv')
                }
            };

            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(checkoutData)
            });

            const data = await response.json();
            
            if (data.success) {
                this.showMessage('Order placed successfully!', 'success');
                setTimeout(() => {
                    window.location.href = `/order-confirmation/${data.orderId}`;
                }, 1500);
            } else {
                this.showMessage(data.message || 'Error processing order', 'error');
            }
        } catch (error) {
            console.error('Error processing checkout:', error);
            this.showMessage('Error processing order', 'error');
        } finally {
            this.hideLoading();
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

// Initialize checkout manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('checkout-form')) {
        new CheckoutManager();
    }
});
