// Store saved emails and cart in localStorage
const savedEmails = JSON.parse(localStorage.getItem('savedEmails') || '[]');
const cart = JSON.parse(localStorage.getItem('cart') || '[]');
let currentStep = 1;
let currentProductId = null;
let currentImageIndex = 0;
let galleryImages = [];

// Initialize cart event handlers
document.addEventListener('DOMContentLoaded', () => {
    // Prevent cart from closing when clicking inside it
    const miniCart = document.getElementById('miniCart');
    miniCart.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    // Close cart when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.cart-widget')) {
            miniCart.classList.remove('show');
        }
    });

    // Initialize cart display
    updateCartDisplay();
});

// Cart functions
function addToCart(productId, quantity, size) {
    const product = products[productId];
    
    // Add item to cart or update quantity if it exists
    const existingItemIndex = cart.findIndex(item => item.id === productId && item.size === size);
    
    if (existingItemIndex > -1) {
        cart[existingItemIndex].quantity += quantity;
    } else {
        const cartItem = {
            id: productId,
            title: product.title,
            price: product.price,
            image: product.image || product.images[0],
            quantity: quantity,
            size: size
        };
        cart.push(cartItem);
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartDisplay();
    showNotification('Added to cart!', 'success');
}
function updateCartDisplay() {
    const cartCount = document.getElementById('cartCount');
    const cartTotal = document.getElementById('cartTotal');
    const cartPreview = document.getElementById('cartPreview');
    const emptyCartMessage = document.getElementById('emptyCartMessage');

    // Remove any existing transition listeners to prevent memory leaks
    const existingItems = cartPreview.querySelectorAll('.cart-item');
    existingItems.forEach(item => {
        const clone = item.cloneNode(true);
        item.parentNode.replaceChild(clone, item);
    });

    let total = 0;
    let count = 0;

    if (cart.length === 0) {
        emptyCartMessage.style.display = 'block';
        cartPreview.innerHTML = '';
    } else {
        emptyCartMessage.style.display = 'none';
        cartPreview.innerHTML = cart.map((item, index) => {
            const itemPrice = parseFloat(item.price.replace('R', ''));
            total += itemPrice * item.quantity;
            count += item.quantity;
            return `
                <div class="cart-item" onclick="event.stopPropagation()">
                    <img src="${item.image}" alt="${item.title}">
                    <div class="cart-item-details">
                        <h4>${item.title}</h4>
                        ${item.size ? `<p>Size: ${item.size}</p>` : ''}
                        <div class="quantity-controls">
                            <button type="button" onclick="event.stopPropagation(); updateCartItemQuantity(${index}, -1, event)" class="quantity-btn minus-btn">
                                <i class="fas fa-minus"></i>
                            </button>
                            <span class="quantity">${item.quantity}</span>
                            <button type="button" onclick="event.stopPropagation(); updateCartItemQuantity(${index}, 1, event)" class="quantity-btn plus-btn">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                        <p class="item-price">R${(itemPrice * item.quantity).toFixed(2)}</p>
                    </div>
                    <button type="button" onclick="event.stopPropagation(); removeFromCart(${index}, event)" class="remove-item">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    cartCount.textContent = count;
    cartTotal.textContent = `R${total.toFixed(2)}`;
}

function removeFromCart(index, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    // Get item details for notification
    const item = cart[index];
    const itemName = item.title;
    
    // Find the cart item element
    const cartItems = document.querySelectorAll('.cart-item');
    const itemToRemove = cartItems[index];
    
    if (itemToRemove) {
        // Add the removing class to trigger animation
        itemToRemove.classList.add('removing');
        
        // Listen for the transition to end
        const handleTransitionEnd = () => {
            // Remove item from cart array
            cart.splice(index, 1);
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartDisplay();
            showNotification(`Removed ${itemName} from cart`, 'info');
            
            // Keep cart open
            const miniCart = document.getElementById('miniCart');
            if (miniCart) {
                miniCart.classList.add('show');
            }
            
            // Remove the event listener
            itemToRemove.removeEventListener('transitionend', handleTransitionEnd);
        };
        
        // Add transition end listener
        itemToRemove.addEventListener('transitionend', handleTransitionEnd);
    } else {
        // Fallback if element not found
        cart.splice(index, 1);
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartDisplay();
        showNotification(`Removed ${itemName} from cart`, 'info');
        
        // Keep cart open
        const miniCart = document.getElementById('miniCart');
        if (miniCart) {
            miniCart.classList.add('show');
        }
    }
}

function updateCartItemQuantity(index, change, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    const item = cart[index];
    const newQuantity = item.quantity + change;
    
    // Ensure quantity stays between 1 and 10
    if (newQuantity >= 1 && newQuantity <= 10) {
        item.quantity = newQuantity;
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartDisplay();
        
        // Show notification for quantity update
        if (change > 0) {
            showNotification(`Increased ${item.title} quantity to ${newQuantity}`, 'success');
        } else {
            showNotification(`Decreased ${item.title} quantity to ${newQuantity}`, 'info');
        }

        // Keep cart open
        const miniCart = document.getElementById('miniCart');
        if (miniCart) {
            miniCart.classList.add('show');
        }
    } else if (newQuantity < 1) {
        // Ask for confirmation before removing
        if (confirm('Remove this item from cart?')) {
            removeFromCart(index, event);
        }
    } else {
        showNotification('Maximum quantity is 10', 'error');
    }
}

// Gallery functions
function showGallery(productId) {
    const product = products[productId];
    galleryImages = product.images || [product.image];
    currentImageIndex = 0;
    
    const gallery = document.getElementById('gallery');
    const galleryImage = document.getElementById('galleryImage');
    const thumbnailsContainer = document.getElementById('galleryThumbnails');
    
    galleryImage.src = galleryImages[0];
    galleryImage.alt = product.title;
    
    // Create thumbnails if there are multiple images
    thumbnailsContainer.innerHTML = galleryImages.map((img, index) => `
        <img src="${img}" 
             alt="Thumbnail ${index + 1}" 
             class="gallery-thumbnail ${index === 0 ? 'active' : ''}"
             onclick="selectImage(${index})">
    `).join('');
    
    gallery.classList.add('active');
}

function closeGallery() {
    document.getElementById('gallery').classList.remove('active');
}

function changeImage(direction) {
    const newIndex = currentImageIndex + direction;
    if (newIndex >= 0 && newIndex < galleryImages.length) {
        selectImage(newIndex);
    }
}

function selectImage(index) {
    currentImageIndex = index;
    const galleryImage = document.getElementById('galleryImage');
    const thumbnails = document.querySelectorAll('.gallery-thumbnail');
    
    galleryImage.src = galleryImages[index];
    
    thumbnails.forEach((thumb, i) => {
        thumb.classList.toggle('active', i === index);
    });
}

        // Removing duplicate functions

        const products = {
            // T-Shirts
            'tshirt1': {
                title: 'Premium Cotton T-Shirt',
                price: 'R150.00',
                description: 'Ultra-soft cotton blend, perfect for everyday wear',
                image: 'tshirt.jpg',
                images: ['tshirt.jpg', 'tshirt-front.jpg', 'tshirt-back.jpg', 'tshirt-detail.jpg'],
                requiresSize: true
            },
            'tshirt2': {
                title: 'Graphic Print T-Shirt',
                price: 'R199.00',
                description: 'Bold urban design on premium cotton',
                image: 'tshirt-graphic.jpg',
                images: ['tshirt-graphic.jpg', 'tshirt-graphic-front.jpg', 'tshirt-graphic-back.jpg'],
                requiresSize: true
            },
            'tshirt3': {
                title: 'Striped Crew Neck',
                price: 'R179.00',
                description: 'Classic striped pattern, casual fit',
                image: 'tshirt-stripe.jpg',
                images: ['tshirt-stripe.jpg', 'tshirt-stripe-front.jpg', 'tshirt-stripe-back.jpg'],
                requiresSize: true
            },
            // Hoodies
            'hoodie1': {
                title: 'Classic Comfort Hoodie',
                price: 'R399.00',
                description: 'Cozy and stylish for those cool evenings',
                image: 'hoodie.jpg',
                images: ['hoodie.jpg', 'hoodie-front.jpg', 'hoodie-back.jpg', 'hoodie-detail.jpg'],
                requiresSize: true
            },
            'hoodie2': {
                title: 'Zip-Up Hoodie',
                price: 'R450.00',
                description: 'Versatile zip-up design with kangaroo pockets',
                image: 'hoodie-zip.jpg',
                images: ['hoodie-zip.jpg', 'hoodie-zip-front.jpg', 'hoodie-zip-back.jpg'],
                requiresSize: true
            },
            'hoodie3': {
                title: 'Tech Fleece Hoodie',
                price: 'R599.00',
                description: 'Lightweight warmth with modern styling',
                image: 'hoodie-tech.jpg',
                images: ['hoodie-tech.jpg', 'hoodie-tech-front.jpg', 'hoodie-tech-back.jpg'],
                requiresSize: true
            },
            // Jackets
            'jacket1': {
                title: 'Leather Jacket',
                price: 'R1200.00',
                description: 'Classic leather jacket with modern details',
                image: 'jacket-leather.jpg',
                images: ['jacket-leather.jpg', 'jacket-leather-front.jpg', 'jacket-leather-back.jpg', 'jacket-leather-detail.jpg'],
                requiresSize: true
            },
            'jacket2': {
                title: 'Denim Jacket',
                price: 'R650.00',
                description: 'Versatile denim jacket for any style',
                image: 'jacket-denim.jpg',
                images: ['jacket-denim.jpg', 'jacket-denim-front.jpg', 'jacket-denim-back.jpg'],
                requiresSize: true
            },
            'jacket3': {
                title: 'Bomber Jacket',
                price: 'R750.00',
                description: 'Stylish bomber with ribbed cuffs',
                image: 'jacket-bomber.jpg',
                images: ['jacket-bomber.jpg', 'jacket-bomber-front.jpg', 'jacket-bomber-back.jpg'],
                requiresSize: true
            },
            // Pants
            'jeans1': {
                title: 'Slim Fit Jeans',
                price: 'R450.00',
                description: 'Perfect fit with premium stretch denim',
                image: 'jeans.jpg',
                images: ['jeans.jpg', 'jeans-front.jpg', 'jeans-back.jpg', 'jeans-detail.jpg'],
                requiresSize: true
            },
            'pants2': {
                title: 'Urban Cargo Pants',
                price: 'R399.00',
                description: 'Modern cargo style with multiple pockets',
                image: 'pants-cargo.jpg',
                images: ['pants-cargo.jpg', 'pants-cargo-front.jpg', 'pants-cargo-back.jpg'],
                requiresSize: true
            },
            'pants3': {
                title: 'Classic Chinos',
                price: 'R350.00',
                description: 'Timeless style for any occasion',
                image: 'pants-chino.jpg',
                images: ['pants-chino.jpg', 'pants-chino-front.jpg', 'pants-chino-back.jpg'],
                requiresSize: true
            },
            // Accessories
            'acc1': {
                title: 'Urban Snapback Cap',
                price: 'R199.00',
                description: 'Adjustable fit with stylish design',
                image: 'cap.jpg',
                images: ['cap.jpg', 'cap-front.jpg', 'cap-back.jpg'],
                requiresSize: false
            },
            'acc2': {
                title: 'Warm Knit Beanie',
                price: 'R150.00',
                description: 'Soft and comfortable winter essential',
                image: 'beanie.jpg',
                images: ['beanie.jpg', 'beanie-front.jpg', 'beanie-back.jpg'],
                requiresSize: false
            },
            'acc3': {
                title: 'Classic Leather Belt',
                price: 'R250.00',
                description: 'Genuine leather with matte black buckle',
                image: 'belt.jpg',
                images: ['belt.jpg', 'belt-front.jpg', 'belt-detail.jpg'],
                requiresSize: false
            },
            // Bedding
            'bedding1': {
                title: 'Luxury Duvet Set',
                price: 'R899.00',
                description: 'Premium cotton with elegant pattern design',
                image: 'bedding-duvet.jpg',
                images: ['bedding-duvet.jpg', 'bedding-duvet-detail.jpg', 'bedding-duvet-pattern.jpg'],
                requiresSize: false
            },
            'bedding2': {
                title: 'Egyptian Cotton Sheets',
                price: 'R699.00',
                description: 'Ultra-soft 400 thread count sheets',
                image: 'bedding-sheets.jpg',
                images: ['bedding-sheets.jpg', 'bedding-sheets-detail.jpg', 'bedding-sheets-texture.jpg'],
                requiresSize: false
            },
            'bedding3': {
                title: 'Memory Foam Pillows',
                price: 'R299.00',
                description: 'Ergonomic support for better sleep',
                image: 'bedding-pillows.jpg',
                images: ['bedding-pillows.jpg', 'bedding-pillows-detail.jpg', 'bedding-pillows-profile.jpg'],
                requiresSize: false
            },
            // Kitchen
            'kitchen1': {
                title: 'Premium Cookware Set',
                price: 'R1499.00',
                description: 'Non-stick ceramic 10-piece set',
                image: 'kitchen-set.jpg',
                images: ['kitchen-set.jpg', 'kitchen-set-pieces.jpg', 'kitchen-set-detail.jpg', 'kitchen-set-coating.jpg'],
                requiresSize: false
            },
            'kitchen2': {
                title: "Chef's Knife Set",
                price: 'R899.00',
                description: 'Professional grade stainless steel',
                image: 'kitchen-knives.jpg',
                images: ['kitchen-knives.jpg', 'kitchen-knives-block.jpg', 'kitchen-knives-detail.jpg'],
                requiresSize: false
            },
            'kitchen3': {
                title: 'Stand Mixer',
                price: 'R2499.00',
                description: 'Powerful 5-speed mixing system',
                image: 'kitchen-appliance.jpg',
                images: ['kitchen-appliance.jpg', 'kitchen-appliance-features.jpg', 'kitchen-appliance-attachments.jpg'],
                requiresSize: false
            },
            // Decor
            'decor1': {
                title: 'Elegant Wall Mirror',
                price: 'R799.00',
                description: 'Modern design with gold finish',
                image: 'decor-mirror.jpg',
                images: ['decor-mirror.jpg', 'decor-mirror-detail.jpg', 'decor-mirror-frame.jpg'],
                requiresSize: false
            },
            'decor2': {
                title: 'Ceramic Vase Set',
                price: 'R450.00',
                description: 'Contemporary design, set of 3',
                image: 'decor-vase.jpg',
                images: ['decor-vase.jpg', 'decor-vase-set.jpg', 'decor-vase-detail.jpg'],
                requiresSize: false
            },
            'decor3': {
                title: 'Designer Throw Cushions',
                price: 'R599.00',
                description: 'Luxurious fabric, set of 4',
                image: 'decor-cushions.jpg',
                images: ['decor-cushions.jpg', 'decor-cushions-set.jpg', 'decor-cushions-detail.jpg', 'decor-cushions-pattern.jpg'],
                requiresSize: false
            },
            // Bathroom
            'bath1': {
                title: 'Luxury Towel Set',
                price: 'R799.00',
                description: 'Egyptian cotton, 6-piece set',
                image: 'bath-towels.jpg',
                images: ['bath-towels.jpg', 'bath-towels-set.jpg', 'bath-towels-detail.jpg', 'bath-towels-texture.jpg'],
                requiresSize: false
            },
            'bath2': {
                title: 'Modern Bath Organizer',
                price: 'R399.00',
                description: 'Sleek design with multiple compartments',
                image: 'bath-organizer.jpg',
                images: ['bath-organizer.jpg', 'bath-organizer-detail.jpg', 'bath-organizer-compartments.jpg'],
                requiresSize: false
            },
            'bath3': {
                title: 'Memory Foam Bath Mat',
                price: 'R299.00',
                description: 'Super absorbent with non-slip base',
                image: 'bath-mat.jpg',
                images: ['bath-mat.jpg', 'bath-mat-texture.jpg', 'bath-mat-base.jpg'],
                requiresSize: false
            }
        };

        function toggleMainCategory(category) {
            const clothingCats = document.getElementById('clothing-categories');
            const homewareCats = document.getElementById('homeware-categories');
            const mainBtns = document.querySelectorAll('.main-category-btn');
            
            mainBtns.forEach(btn => {
                btn.classList.remove('active');
                if (btn.textContent.toLowerCase().includes(category)) {
                    btn.classList.add('active');
                }
            });

            if (category === 'clothing') {
                clothingCats.classList.remove('hidden');
                homewareCats.classList.add('hidden');
                filterCategory('all');
            } else {
                homewareCats.classList.remove('hidden');
                clothingCats.classList.add('hidden');
                filterCategory('all-home');
            }
        }

        function filterCategory(category) {
            const buttons = document.querySelectorAll('.category-btn');
            buttons.forEach(button => {
                button.classList.remove('active');
                if (button.textContent.toLowerCase().includes(category)) {
                    button.classList.add('active');
                }
            });

            // Filter products
            const products = document.querySelectorAll('.product-card');
            products.forEach(product => {
                if (category === 'all' || 
                    category === 'all-home' && (
                        product.dataset.category === 'bedding' ||
                        product.dataset.category === 'kitchen' ||
                        product.dataset.category === 'decor' ||
                        product.dataset.category === 'bathroom'
                    ) ||
                    product.dataset.category === category) {
                    product.classList.remove('hidden');
                } else {
                    product.classList.add('hidden');
                }
            });
        }

        function quickBuy(productId, event, isAddToCart = false) {
            event.preventDefault(); // Prevent any default button behavior
            
            if (isAddToCart) {
                const product = products[productId];
                const size = product.requiresSize ? 'M' : ''; // Default size for add to cart
                addToCart(productId, 1, size);
                return;
            }
            
            currentProductId = productId;
            const product = products[productId];
            
            // Reset to first step
            currentStep = 1;
            document.querySelectorAll('.checkout-step').forEach(step => {
                step.classList.remove('active');
            });
            document.getElementById('step1').classList.add('active');
            
            // Initialize quantity input if it doesn't exist
            if (!document.getElementById('quantity')) {
                const quantityInput = document.createElement('input');
                quantityInput.type = 'number';
                quantityInput.id = 'quantity';
                quantityInput.className = 'checkout-input';
                quantityInput.value = '1';
                quantityInput.min = '1';
                quantityInput.max = '10';
                document.querySelector('.checkout-form').insertBefore(quantityInput, document.getElementById('sizeSelect'));
            } else {
                document.getElementById('quantity').value = '1';
            }

            // Set modal content
            document.getElementById('modalTitle').innerText = product.title;
            document.getElementById('modalDescription').innerText = product.description;
            document.getElementById('modalPrice').innerText = product.price;
            document.getElementById('modalImage').src = product.image;
            
            // Reset form
            document.getElementById('quantity').value = '1';
            document.getElementById('sizeSelect').value = '';
            
            // Hide size select if not required
            const sizeSelect = document.getElementById('sizeSelect');
            sizeSelect.style.display = product.requiresSize ? 'block' : 'none';
            
            // Position modal near click
            const quickBuyModal = document.getElementById('quickBuyModal');
            const modalContent = quickBuyModal.querySelector('.modal-content');
            
            // Get click coordinates
            const x = event.clientX;
            const y = event.clientY;
            
            // Calculate position ensuring modal stays within viewport
            const modalWidth = 500; // max-width of modal
            const modalHeight = Math.min(window.innerHeight * 0.95, modalContent.scrollHeight || 600);
            
            // Calculate left position
            let left = x - (modalWidth / 2);
            left = Math.max(20, Math.min(left, window.innerWidth - modalWidth - 20));
            
            // Calculate top position
            let top = y - 20;
            top = Math.max(20, Math.min(top, window.innerHeight - modalHeight - 20));
            
            // Set modal content position
            modalContent.style.position = 'absolute';
            modalContent.style.left = left + 'px';
            modalContent.style.top = top + window.scrollY + 'px';
            modalContent.style.margin = '0';
            
            // Show modal with animation
            quickBuyModal.style.display = 'block';
            setTimeout(() => quickBuyModal.classList.add('active'), 10);

            // Check for saved emails
            if (savedEmails.length > 0) {
                const savedEmailsContainer = document.getElementById('savedEmails');
                savedEmailsContainer.innerHTML = '';
                savedEmails.forEach(email => {
                    const div = document.createElement('div');
                    div.className = 'saved-email-item';
                    div.textContent = email;
                    div.onclick = () => {
                        document.getElementById('customerEmail').value = email;
                        savedEmailsContainer.classList.add('hidden');
                    };
                    savedEmailsContainer.appendChild(div);
                });
            }

            // Show saved emails when email input is focused
            document.getElementById('customerEmail').addEventListener('focus', function() {
                if (savedEmails.length > 0) {
                    document.getElementById('savedEmails').classList.remove('hidden');
                }
            });
        }
        
        function closeModal() {
            // Hide modal with animation
            const modal = document.getElementById('quickBuyModal');
            const modalContent = modal.querySelector('.modal-content');
            
            // Start fade out animation
            modal.classList.remove('active');
            
            // Wait for animation to complete before resetting
            setTimeout(() => {
                // Reset modal position
                modalContent.style.left = '';
                modalContent.style.top = '';
                modalContent.style.margin = '';
                
                // Hide the modal
                modal.style.display = 'none';
                
                // Reset all form fields
                document.querySelectorAll('.checkout-input').forEach(input => {
                    input.value = '';
                    input.classList.remove('error');
                });
                
                // Reset to first step
                currentStep = 1;
                document.querySelectorAll('.checkout-step').forEach(step => {
                    step.classList.remove('active');
                });
                document.getElementById('step1').classList.add('active');
                
                // Hide saved emails
                document.getElementById('savedEmails').classList.add('hidden');
                
                // Restore body scroll
                document.body.style.overflow = 'auto';
            }, 300);
        }

        function nextStep(step, isAddToCart = false) {
            const validateStep = () => {
                switch(step) {
                    case 1:
                        const quantity = parseInt(document.getElementById('quantity').value);
                        const size = document.getElementById('sizeSelect').value;
                        const product = products[currentProductId];
                        
                        if (quantity < 1 || quantity > 10) {
                            showNotification('Please select a quantity between 1 and 10', 'error');
                            return false;
                        }
                        
                        if (product.requiresSize && !size) {
                            showNotification('Please select a size', 'error');
                            document.getElementById('sizeSelect').classList.add('error');
                            return false;
                        }
                        
                        // If this is an Add to Cart action, add to cart and close modal
                        if (isAddToCart) {
                            addToCart(currentProductId, quantity, size);
                            closeModal();
                            return false; // Return false to prevent moving to next step
                        }
                        
                        const email = document.getElementById('customerEmail').value;
                        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                        
                        if (!email || !emailRegex.test(email)) {
                            showNotification('Please enter a valid email address', 'error');
                            document.getElementById('customerEmail').classList.add('error');
                            return false;
                        }
                        
                        // Save email if it's not already saved
                        if (!savedEmails.includes(email)) {
                            savedEmails.push(email);
                            localStorage.setItem('savedEmails', JSON.stringify(savedEmails));
                        }
                        return true;

                    case 2:
                        const required = ['firstName', 'lastName', 'address', 'city', 'postalCode', 'phone'];
                        let valid = true;
                        required.forEach(id => {
                            const input = document.getElementById(id);
                            if (!input.value.trim()) {
                                input.classList.add('error');
                                valid = false;
                            }
                        });
                        if (!valid) {
                            showNotification('Please fill in all required fields', 'error');
                            return false;
                        }
                        // Update order summary
                        updateOrderSummary();
                        return true;
                }
                return true;
            };

            if (validateStep()) {
                document.querySelectorAll('.checkout-step').forEach(step => {
                    step.classList.remove('active');
                });
                document.getElementById(`step${step + 1}`).classList.add('active');
                currentStep = step + 1;
            }
        }

        function updateOrderSummary() {
            const product = products[currentProductId];
            const price = parseInt(product.price.replace('R', ''));
            const shipping = 60; // R60 shipping fee

            document.getElementById('summaryImage').src = product.image;
            document.getElementById('summaryTitle').innerText = product.title;
            document.getElementById('summarySize').innerText = `Size: ${document.getElementById('sizeSelect').value}`;
            document.getElementById('summaryPrice').innerText = product.price;
            document.getElementById('summarySubtotal').innerText = `R${price.toFixed(2)}`;
            document.getElementById('summaryTotal').innerText = `R${(price + shipping).toFixed(2)}`;

            const address = `${document.getElementById('firstName').value} ${document.getElementById('lastName').value}
                           ${document.getElementById('address').value}
                           ${document.getElementById('city').value} ${document.getElementById('postalCode').value}
                           Phone: ${document.getElementById('phone').value}`;
            document.getElementById('summaryAddress').innerText = address;
        }

        // Remove error state when user starts typing/selecting
        document.getElementById('customerEmail').addEventListener('input', function() {
            this.classList.remove('error');
        });
        
        document.getElementById('sizeSelect').addEventListener('change', function() {
            this.classList.remove('error');
        });
        
        async function initiatePaystackPayment(price, quantity = 1, productId = null, size = null) {
            const email = document.getElementById('customerEmail').value;
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            // Validate email
            if (!email || !emailRegex.test(email)) {
                showNotification('Please enter a valid email address', 'error');
                document.getElementById('customerEmail').classList.add('error');
                return;
            }

            // Validate email
            if (!email || !emailRegex.test(email)) {
                showNotification('Please enter a valid email address', 'error');
                document.getElementById('customerEmail').classList.add('error');
                return;
            }

            const product = products[currentProductId];
            const checkoutButton = document.querySelector('#quickBuyModal .checkout-button');
            
            try {
                checkoutButton.disabled = true;
                checkoutButton.innerHTML = '<div class="loader"></div> Processing...';

                // Prepare Paystack payment data
                const amount = parseInt(product.price.replace('R', '')) * 100; // Convert to cents
                const email = document.getElementById('customerEmail').value;
                
                const paymentData = {
                    key: 'pk_test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', // Replace with your Paystack public key
                    email: email,
                    amount: amount,
                    currency: 'ZAR',
                    ref: 'UT_' + Math.floor((Math.random() * 1000000000) + 1),
                    metadata: {
                        productId: currentProductId,
                        size: size,
                        custom_fields: [
                            {
                                display_name: "Product Name",
                                variable_name: "product_name",
                                value: product.title
                            },
                            {
                                display_name: "Size",
                                variable_name: "size",
                                value: size
                            }
                        ]
                    },
                    callback: function(response) {
                        // This runs after successful payment
                        showNotification('Payment successful! Processing your order...', 'success');
                        verifyTransaction(response.reference);
                    },
                    onClose: function() {
                        checkoutButton.disabled = false;
                        checkoutButton.innerHTML = 'Checkout with Paystack';
                    }
                };

                // Initialize Paystack payment
                const handler = PaystackPop.setup(paymentData);
                handler.openIframe();

            } catch (error) {
                showNotification('Payment initialization failed. Please try again.', 'error');
                checkoutButton.disabled = false;
                checkoutButton.innerHTML = 'Checkout with Paystack';
            }
        }

        async function verifyTransaction(reference) {
            try {
                // In production, call your backend to verify the transaction
                const response = await fetch(`/api/verify-payment/${reference}`);
                const data = await response.json();
                
                if (data.status === 'success') {
                    window.location.href = `/order-confirmation/${reference}`;
                } else {
                    throw new Error('Payment verification failed');
                }
            } catch (error) {
                showNotification('Payment verification failed. Please contact support.', 'error');
            }
        }

        // Simulate payment processing (replace with actual PayShap API in production)
        function simulatePayment(paymentData) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve({
                        success: true,
                        orderId: 'ORD' + Math.random().toString(36).substr(2, 9)
                    });
                }, 2000);
            });
        }

        function showNotification(message, type = 'info') {
            const notification = document.createElement('div');
            notification.className = `notification ${type}`;
            notification.textContent = message;
            document.body.appendChild(notification);

            setTimeout(() => {
                notification.classList.add('show');
                setTimeout(() => {
                    notification.classList.remove('show');
                    setTimeout(() => notification.remove(), 300);
                }, 3000);
            }, 100);
        }

        // Cart Functions
        function addToCart(productId, quantity = 1, size = null) {
            const product = products[productId];
            const cartItem = {
                id: productId,
                title: product.title,
                price: parseFloat(product.price.replace('R', '')),
                quantity: quantity,
                size: size,
                image: product.image || (product.images && product.images[0])
            };

            const existingItemIndex = cart.findIndex(item => 
                item.id === productId && item.size === size
            );

            if (existingItemIndex > -1) {
                cart[existingItemIndex].quantity += quantity;
            } else {
                cart.push(cartItem);
            }

            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartDisplay();
            showNotification('Item added to cart', 'success');
        }

        function updateCartDisplay() {
            const cartCount = document.getElementById('cartCount');
            const cartTotal = document.getElementById('cartTotal');
            const cartPreview = document.getElementById('cartPreview');
            const miniCart = document.getElementById('miniCart');

            const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
            const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

            cartCount.textContent = itemCount;
            cartTotal.textContent = `R${total.toFixed(2)}`;

            // Update mini cart
            cartPreview.innerHTML = cart.map(item => `
                <div class="mini-cart-item">
                    <img src="${item.image}" alt="${item.title}" width="50">
                    <div class="mini-cart-details">
                        <h4>${item.title}</h4>
                        <p>${item.size ? `Size: ${item.size}` : ''}</p>
                        <p>R${item.price.toFixed(2)} x ${item.quantity}</p>
                    </div>
                    <button onclick="removeFromCart('${item.id}', '${item.size}')">&times;</button>
                </div>
            `).join('');

            // Show/hide empty cart message
            const emptyMessage = document.getElementById('emptyCartMessage');
            if (itemCount === 0) {
                emptyMessage.classList.remove('hidden');
                cartPreview.classList.add('hidden');
            } else {
                emptyMessage.classList.add('hidden');
                cartPreview.classList.remove('hidden');
            }
        }

        function removeFromCart(productId, size) {
            const index = cart.findIndex(item => 
                item.id === productId && item.size === size
            );
            if (index > -1) {
                cart.splice(index, 1);
                localStorage.setItem('cart', JSON.stringify(cart));
                updateCartDisplay();
                showNotification('Item removed from cart', 'info');
            }
        }

        // Gallery Functions
        function showGallery(productId) {
            const product = products[productId];
            const lightbox = document.createElement('div');
            lightbox.className = 'lightbox';
            lightbox.innerHTML = `
                <div class="lightbox-content">
                    <span class="close-lightbox" onclick="closeLightbox()">&times;</span>
                    <img src="${product.images[currentImageIndex]}" alt="${product.title}" id="lightboxImage">
                    <div class="lightbox-thumbnails">
                        ${product.images.map((img, index) => `
                            <img src="${img}" 
                                 onclick="changeImage(${index})" 
                                 class="thumbnail${index === currentImageIndex ? ' active' : ''}"
                                 alt="Thumbnail ${index + 1}">
                        `).join('')}
                    </div>
                    <button class="gallery-nav prev" onclick="changeImage(${currentImageIndex - 1})">&lt;</button>
                    <button class="gallery-nav next" onclick="changeImage(${currentImageIndex + 1})">&gt;</button>
                </div>
            `;
            document.body.appendChild(lightbox);
            setTimeout(() => lightbox.classList.add('active'), 10);
        }

        function closeLightbox() {
            const lightbox = document.querySelector('.lightbox');
            lightbox.classList.remove('active');
            setTimeout(() => lightbox.remove(), 300);
        }

        function changeImage(index) {
            const product = products[currentProductId];
            if (index < 0) index = product.images.length - 1;
            if (index >= product.images.length) index = 0;
            
            currentImageIndex = index;
            const lightboxImage = document.getElementById('lightboxImage');
            const thumbnails = document.querySelectorAll('.thumbnail');
            
            lightboxImage.src = product.images[index];
            thumbnails.forEach((thumb, i) => {
                thumb.classList.toggle('active', i === index);
            });
        }

        // Initialize cart display on page load
        document.addEventListener('DOMContentLoaded', updateCartDisplay);

        // Close modal when clicking outside
        function proceedToCheckout() {
            // For individual item checkout from the modal
            if (currentProductId) {
                const product = products[currentProductId];
                const quantity = parseInt(document.getElementById('quantity').value) || 1;
                const size = document.getElementById('sizeSelect').value;
                
                if (product.requiresSize && !size) {
                    showNotification('Please select a size', 'error');
                    return;
                }
                
                initiatePaystackPayment(product.price, quantity, currentProductId, size);
                return;
            }
            
            // For cart checkout
            if (cart.length === 0) {
                showNotification('Your cart is empty', 'error');
                return;
            }
            
            // Show the quick buy modal with cart items
            const quickBuyModal = document.getElementById('quickBuyModal');
            const modalContent = quickBuyModal.querySelector('.modal-content');
            
            // Reset modal position
            modalContent.style.left = '';
            modalContent.style.top = '';
            modalContent.style.margin = '';
            
            // Set modal content for cart checkout
            let cartTotal = 0;
            cart.forEach(item => {
                cartTotal += item.price * item.quantity;
            });
            
            document.getElementById('modalTitle').innerText = 'Checkout';
            document.getElementById('modalDescription').innerText = `${cart.length} item(s) in cart`;
            document.getElementById('modalPrice').innerText = `Total: R${cartTotal.toFixed(2)}`;
            
            // Hide size and quantity inputs since we already have them
            document.getElementById('sizeSelect').style.display = 'none';
            document.getElementById('quantity').parentElement.style.display = 'none';
            
            // Show the modal
            modal.classList.add('active');
        }

        window.onclick = function(event) {
            const modal = document.getElementById('quickBuyModal');
            const lightbox = document.querySelector('.lightbox');
            const miniCart = document.getElementById('miniCart');
            
            if (event.target === modal) {
                closeModal();
            }
            if (lightbox && event.target === lightbox) {
                closeLightbox();
            }
            // Only close mini cart when clicking outside and not on cart controls
            if (!event.target.closest('.cart-widget') && 
                !event.target.closest('.quantity-controls') && 
                !event.target.closest('.remove-item')) {
                miniCart.classList.remove('show');
            }
        }