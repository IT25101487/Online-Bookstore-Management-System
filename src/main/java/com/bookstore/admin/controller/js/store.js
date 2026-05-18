/**
 * Storefront UX Logic (Frontend APIs and interactions)
 */

window.storeApp = {
    apiBase: '/api/store',
    state: {
        books: [],
        cart: [],
        wishlist: [],
        currentUser: null,
        reviews: {}
    },

    // Initialization bindings per page
    async initCatalog() {
        try {
            const response = await fetch(`${this.apiBase}/books`);
            if (response.ok) {
                this.state.books = await response.json();
                this.renderCatalog(this.state.books);
            }
        } catch (error) {
            console.error("Failed to fetch catalog:", error);
        }

        this.updateCartBadge();

        // Setup Category Filtering
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Update active class
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');

                // Filter catalog
                const cat = e.target.innerText;
                const filtered = cat === 'All' ? this.state.books : this.state.books.filter(b => b.category === cat);
                this.renderCatalog(filtered);
            });
        });
    },

    initCart() {
        this.updateCartBadge();
        this.renderCart();
    },

    initProfile() {
        this.updateCartBadge();
        const user = localStorage.getItem('storeUser');
        if (user) {
            this.state.currentUser = JSON.parse(user);
            document.getElementById('auth-section').style.display = 'none';
            document.getElementById('profile-section').style.display = 'block';
            document.getElementById('user-display-name').innerText = `Welcome, ${this.state.currentUser.name}!`;
            document.getElementById('user-display-email').innerText = this.state.currentUser.email;
            this.renderWishlist();
            this.renderOrderHistory();
        } else {
            document.getElementById('auth-section').style.display = 'block';
            document.getElementById('profile-section').style.display = 'none';
        }
    },

    async renderOrderHistory() {
        const cont = document.getElementById('orders-container');
        if (!cont) return;
        const user = this.state.currentUser;
        if (!user) return;

        cont.innerHTML = '<p class="text-muted">Loading orders...</p>';

        try {
            const res = await fetch(`${this.apiBase}/orders/history/${encodeURIComponent(user.name)}`);
            if (!res.ok) { cont.innerHTML = '<p class="text-muted">Failed to load orders.</p>'; return; }
            const orders = await res.json();

            if (orders.length === 0) {
                cont.innerHTML = '<p class="text-muted">No orders placed yet.</p>';
                return;
            }

            cont.innerHTML = '';
            orders.forEach(order => {
                const badgeColor = order.status === 'Completed' ? '#10b981' : (order.status === 'Cancelled' ? '#ef4444' : '#f59e0b');
                cont.innerHTML += `
                    <div style="background:rgba(0,0,0,0.03); border-radius:10px; padding:16px; margin-bottom:12px; border-left: 4px solid ${badgeColor};">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <strong style="color:#6366f1;">${order.orderRef}</strong>
                            <span style="background:${badgeColor}; color:white; padding:3px 10px; border-radius:20px; font-size:12px; font-weight:600;">${order.status}</span>
                        </div>
                        <p style="margin:4px 0; font-size:14px;"><strong>Books:</strong> ${order.orderedBooks || 'N/A'}</p>
                        <p style="margin:4px 0; font-size:14px;"><strong>Items:</strong> ${order.itemsCount} &bull; <strong>Total:</strong> LKR ${order.totalAmount.toLocaleString()}</p>
                        <p style="margin:4px 0; font-size:14px;"><strong>Payment:</strong> ${order.paymentMethod || 'N/A'} <span style="font-size:12px; color:${order.paymentStatus === 'Completed' ? '#10b981' : '#f59e0b'};">(${order.paymentStatus === 'Completed' ? 'Paid' : 'Pending'})</span></p>
                        <p style="margin:4px 0; font-size:13px; color:#64748b;"><ion-icon name="location-outline"></ion-icon> ${order.shippingAddress || 'N/A'}</p>
                    </div>
                `;
            });
        } catch (err) {
            console.error('Order history error:', err);
            cont.innerHTML = '<p class="text-muted">Error loading orders.</p>';
        }
    },

    // Catalog Methods
    renderCatalog(booksArr) {
        const grid = document.getElementById('book-grid');
        if (!grid) return;
        grid.innerHTML = '';
        if (booksArr.length === 0) {
            grid.innerHTML = '<p class="text-muted" style="grid-column: 1/-1; text-align:center;">No books found matching criteria.</p>';
            return;
        }

        const covers = [
            'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1553095066-5014bc7b7f2d?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1604871000636-074fa5117945?w=400&h=600&fit=crop'
        ];

        booksArr.forEach(book => {
            const isOut = book.stock === 0;
            const defaultCover = covers[(book.id || 1) % covers.length];
            const imgSrc = (book.imageUrl && book.imageUrl.trim() !== '') ? book.imageUrl : defaultCover;
            grid.innerHTML += `
                <div class="book-card">
                    <div style="height:260px; border-radius:8px; background-image:url('${imgSrc}'); background-size:cover; background-position:center; margin-bottom:20px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);"></div>
                    <h3>${book.title}</h3>
                    <p>${book.author}</p>
                    <div class="price">LKR ${book.price.toLocaleString()}</div>
                    <div class="card-actions">
                        <button class="btn ${isOut ? 'btn-outline' : 'btn-primary'} btn-block" 
                            ${isOut ? 'disabled' : ''} onclick="storeApp.addToCart(${book.id})">
                                ${isOut ? 'Out of Stock' : '<ion-icon name="cart"></ion-icon> Add to Cart'}
                        </button>
                        <button class="btn btn-outline" onclick="storeApp.openBookDetail(${book.id})">
                            <ion-icon name="eye"></ion-icon>
                        </button>
                    </div>
                </div>
            `;
        });
    },

    searchBooks() {
        const query = document.getElementById('searchInput').value.toLowerCase();
        const res = this.state.books.filter(b => b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query));
        this.renderCatalog(res);
    },

    // Modals & Details
    openBookDetail(id) {
        const book = this.state.books.find(b => b.id === id);
        if (!book) return;

        const modal = document.getElementById('book-modal');
        const content = document.getElementById('modal-content');

        let stars = '';
        for (let i = 0; i < 5; i++) {
            stars += `<ion-icon name="${i < Math.floor(book.rating) ? 'star' : 'star-outline'}" style="color:#f59e0b;"></ion-icon>`;
        }

        const covers = [
            'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1553095066-5014bc7b7f2d?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=400&h=600&fit=crop',
            'https://images.unsplash.com/photo-1604871000636-074fa5117945?w=400&h=600&fit=crop'
        ];
        const defaultCover = covers[(book.id || 1) % covers.length];
        const modalImg = (book.imageUrl && book.imageUrl.trim() !== '') ? book.imageUrl : defaultCover;

        content.innerHTML = `
            <div style="width:200px; height:300px; border-radius:12px; background-image:url('${modalImg}'); background-size:cover; background-position:center; flex-shrink:0; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);"></div>
            <div class="detail-info">
                <h2>${book.title}</h2>
                <div class="author">${book.author}</div>
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
                    ${stars} <span>(${book.rating})</span>
                </div>
                <div class="price">LKR ${book.price.toLocaleString()}</div>
                <p class="text-muted" style="margin-bottom:24px;">A fantastic book providing profound insights and an engaging narrative. 
                Perfect for readers exploring the works by ${book.author}. Currently ${book.stock > 0 ? book.stock + ' in stock' : 'Out of Stock'}.</p>
                <div style="display:flex; gap:16px; margin-top:auto;">
                    <button class="btn btn-primary" ${book.stock === 0 ? 'disabled' : ''} onclick="storeApp.addToCart(${book.id}); storeApp.closeModal();">Add to Cart</button>
                    <button class="btn btn-outline" onclick="storeApp.addToWishlist(${book.id})"><ion-icon name="heart-outline"></ion-icon> Wishlist</button>
                </div>
            </div>
            <div style="flex-basis: 100%;" class="reviews-section">
                <h3>Customer Reviews</h3>
                <div class="review-item">
                    <strong>John Doe</strong>
                    <p class="text-muted">Masterpiece. Couldn't put it down.</p>
                </div>
            </div>
        `;
        // Flexwrap fix for the layout
        content.style.flexWrap = 'wrap';

        modal.classList.add('active');
    },

    closeModal() {
        document.getElementById('book-modal').classList.remove('active');
    },

    // Cart Logic
    addToCart(id) {
        const book = this.state.books.find(b => b.id === id);
        let cartItems = JSON.parse(localStorage.getItem('storeCart') || '[]');
        cartItems.push(book);
        localStorage.setItem('storeCart', JSON.stringify(cartItems));
        this.updateCartBadge();
        // Give subtle feedback (you would normally use a toast here)
        alert(`Added "${book.title}" to cart!`);
    },

    updateCartBadge() {
        const items = JSON.parse(localStorage.getItem('storeCart') || '[]');
        const badge = document.getElementById('cart-badge');
        if (badge) {
            badge.innerText = items.length;
            badge.style.display = items.length > 0 ? 'inline-block' : 'none';
        }
    },

    renderCart() {
        const list = document.getElementById('cart-list');
        if (!list) return;

        const items = JSON.parse(localStorage.getItem('storeCart') || '[]');
        if (items.length === 0) {
            list.innerHTML = '<div class="empty-state">Your cart is empty. Keep shopping!</div>';
            document.getElementById('cart-subtotal').innerText = 'LKR 0.00';
            document.getElementById('cart-tax').innerText = 'LKR 0.00';
            document.getElementById('cart-total').innerText = 'LKR 0.00';
            document.getElementById('cart-count').innerText = 0;
            return;
        }

        let total = 0;
        list.innerHTML = '';
        items.forEach((item, index) => {
            total += item.price;
            list.innerHTML += `
                <div class="cart-item-row">
                    <div class="cart-item-info">
                        <ion-icon name="book-outline"></ion-icon>
                        <div>
                            <h4>${item.title}</h4>
                            <p class="text-muted">${item.author}</p>
                        </div>
                    </div>
                    <div style="font-weight:700; font-size:18px;">LKR ${item.price.toLocaleString()}</div>
                    <button class="btn btn-outline"
               
                     onclick="storeApp.removeFromCart(${index})">
                     Remove
                     </button>
                </div>
            `;
        });

        const tax = total * 0.08;
        document.getElementById('cart-subtotal').innerText = 'LKR ' + total.toLocaleString();
        document.getElementById('cart-tax').innerText = 'LKR ' + tax.toLocaleString();
        document.getElementById('cart-total').innerText = 'LKR ' + (total + tax).toLocaleString();
        document.getElementById('cart-count').innerText = items.length;
    },

    removeFromCart(index) {
        let items = JSON.parse(localStorage.getItem('storeCart') || '[]');
        items.splice(index, 1);
        localStorage.setItem('storeCart', JSON.stringify(items));
        this.renderCart();
        this.updateCartBadge();
    },

    togglePaymentForm() {
        const method = document.querySelector('input[name="payment"]:checked').value;
        const details = document.getElementById('card-details');
        if (details) details.style.display = (method === 'card') ? 'block' : 'none';
    },

    async checkout() {
        const items = JSON.parse(localStorage.getItem('storeCart') || '[]');
        if (items.length === 0) return alert('Add items to cart first.');

        const userJson = localStorage.getItem('storeUser');
        if (!userJson) return alert('Please Login via Profile page to checkout!');
        const userObj = JSON.parse(userJson);

        const shippingAddr = document.getElementById('shipping-address').value;
        if (!shippingAddr) return alert('Please provide a shipping address.');

        const method = document.querySelector('input[name="payment"]:checked').value;
        if (method === 'card') {
            const cc = document.getElementById('cc-number').value;
            const exp = document.getElementById('cc-exp').value;
            const cvv = document.getElementById('cc-cvv').value;
            if (!cc || !exp || !cvv) {
                return alert('Please fill out all Credit Card details.');
            }
        }

        let total = items.reduce((acc, item) => acc + item.price, 0);
        const tax = total * 0.08;
        const totalWithTax = total + tax;

        const orderData = {
            customerName: userObj.name,
            itemsCount: items.length,
            totalAmount: totalWithTax,
            shippingAddress: shippingAddr,
            orderedBooks: items.map(i => i.title).join(', '),
            status: 'Pending',
            paymentMethod: method === 'cod' ? 'cash on delivery' : 'card payment',
            paymentStatus: method === 'cod' ? 'Pending' : 'Completed',
            transactionId: method === 'card' ? 'TXN-' + Date.now() : null
        };

        try {
            const response = await fetch(`${this.apiBase}/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderData)
            });

            if (response.ok) {
                const savedOrder = await response.json();
                const msg = method === 'cod' ? 'Order processed via Cash on Delivery!' : 'Payment Successful via Card! Order placed.';
                alert(`${msg}\nOrder Ref: ${savedOrder.orderRef}`);
                localStorage.setItem('storeCart', '[]');
                window.location.href = 'store.html';
            } else {
                alert('Checkout failed. Please try again.');
            }
        } catch (error) {
            console.error('Checkout error:', error);
            alert('Something went wrong. Check console.');
        }
    },

    // Auth & Profile Logic
    switchAuth(mode) {
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        event.target.classList.add('active');
        if (mode === 'login') {
            document.getElementById('login-form').style.display = 'block';
            document.getElementById('register-form').style.display = 'none';
        } else {
            document.getElementById('login-form').style.display = 'none';
            document.getElementById('register-form').style.display = 'block';
        }
    },

    async login(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        try {
            const res = await fetch('/api/store/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            if (res.ok) {
                const userObj = await res.json();
                if (userObj.role === 'Admin') {
                    localStorage.setItem('adminAuth', 'true');
                    window.location.href = 'index.html';
                } else {
                    localStorage.setItem('storeUser', JSON.stringify(userObj));
                    this.initProfile();
                }
            } else {
                alert('Invalid credentials or user not found.');
            }
        } catch (err) {
            console.error('Login error:', err);
        }
    },

    async register(e) {
        e.preventDefault();
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;
        try {
            const res = await fetch('/api/store/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, role: 'Customer', password })
            });
            if (res.ok) {
                const userObj = await res.json();
                localStorage.setItem('storeUser', JSON.stringify(userObj));
                alert('Registration successful! Welcome, ' + userObj.name);
                this.initProfile();
            } else {
                const err = await res.json();
                alert(err.error || 'Registration failed.');
            }
        } catch (err) {
            console.error('Register error:', err);
        }
    },

    syncUserToAdmin(userObj) {
        let users = JSON.parse(localStorage.getItem('smartShelfUsers') || '[]');
        if (!users.find(u => u.email === userObj.email)) {
            users.push({
                id: users.length ? Math.max(...users.map(u => u.id || 0)) + 1 : 101,
                name: userObj.name,
                email: userObj.email,
                role: userObj.role
            });
            localStorage.setItem('smartShelfUsers', JSON.stringify(users));
        }
    },

    logout() {
        localStorage.removeItem('storeUser');
        this.initProfile();
    },

    async addToWishlist(id) {
        const userJson = localStorage.getItem('storeUser');
        if (!userJson) { alert('Please login to add to wishlist!'); return; }
        const userObj = JSON.parse(userJson);
        try {
            await fetch('/api/store/wishlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: userObj.id, bookId: id })
            });
            alert('Added to wishlist!');
        } catch (err) {
            console.error('Wishlist error:', err);
        }
        this.closeModal();
    },

    renderWishlist() {
        const cont = document.getElementById('wishlist-container');
        if (!cont) return;
        const wlist = JSON.parse(localStorage.getItem('storeWishlist') || '[]');
        if (wlist.length === 0) {
            cont.innerHTML = '<p class="text-muted">Your wishlist is empty.</p>';
            return;
        }
        cont.innerHTML = '';
        wlist.forEach(item => {
            cont.innerHTML += `
                <div class="wishlist-item">
                    <div>
                        <strong style="display:block;">${item.title}</strong>
                        <span class="text-muted text-sm">LKR ${item.price.toLocaleString()}</span>
                    </div>
                    <button class="btn btn-sm btn-primary" onclick="storeApp.addToCart(${item.id})">Move to Cart</button>
                </div>
            `;
        });
    }

};
