
var webstore = new Vue({
    el: '#app',

    data: {
        sitename: 'Middlesex Skills Workshops',
        showProduct: true,
        search: '',
        sortBy: 'subject',
        sortOrder: 'asc',

        venue: {
            place: 'Middlesex University',
            block: 'Block 16'
        },

        lessons: [
            {
                id: 1001,
                subject: 'AI Fundamentals',
                professor: 'Aisha Fernandes',
                date: '2026-12-07',
                time: '4:00 PM - 5:00 PM',
                price: 100,
                image: 'image/AI fundamentals.svg',
                availableInventory: 4,
                rating: 4,
                description: 'Learn how artificial intelligence works in everyday life.'
            },
            {
                id: 1002,
                subject: 'Robotics Workshop',
                professor: 'Fathima Jill',
                date: '2026-12-08',
                time: '5:00 PM - 6:00 PM',
                price: 110,
                image: 'image/Robotic Workshop.svg',
                availableInventory: 4,
                rating: 5,
                description: 'Explore robots and learn how they perform different tasks.'
            },
            {
                id: 1004,
                subject: 'Computer Vision Skills',
                professor: 'Daniel Rahman',
                date: '2026-12-10',
                time: '5:00 PM - 6:00 PM',
                price: 100,
                image: 'image/Compute vision skil.svg',
                availableInventory: 4,
                rating: 5,
                description: 'Discover how computers recognise objects and images.'
            },
            {
               
                id: 1006,
                subject: 'Cyber Safety',
                professor: 'Ibrahim Lewis',
                date: '2026-12-15',
                time: '5:00 PM - 6:00 PM',
                price: 90,
                image: 'image/Cyber safety.svg',
                availableInventory: 4,
                rating: 5,
                description: 'Learn useful ways to protect your online information.'
            },
            {
                id: 1008,
                subject: 'Drone Technology',
                professor: 'Sofia Khan',
                date: '2026-12-17',
                time: '5:00 PM - 6:00 PM',
                price: 120,
                image: 'image/Drone technology.svg',
                availableInventory: 4,
                rating: 5,
                description: 'Learn the basics of drone movement and navigation.'
            },
            {
                id: 1009,
                subject: 'Human and Robot Interaction',
                professor: 'Adam Nair',
                date: '2026-12-21',
                time: '4:00 PM - 5:00 PM',
                price: 90,
                image: 'images/interaction.svg',
                availableInventory: 4,
                rating: 4,
                description: 'Explore how humans communicate and work with robots.'
                $
            },
            {
                id: 1012,
                subject: 'Creative Painting',
                professor: 'Yusuf Thomas',
                date: '2026-12-24',
                time: '5:00 PM - 6:00 PM',
                price: 70,
                image: 'image/Watercolour.svg',
                availableInventory: 4,
                rating: 5,
                description: 'Learn painting techniques and how to mix colours.'
            },
            {
                id: 1013,
                subject: 'Digital Illustration',
                professor: 'Isabella Menon',
                date: '2026-12-28',
                time: '4:00 PM - 5:00 PM',
                price: 70,
                image: 'image/Digital illustrator.svg',
                availableInventory: 4,
                rating: 4,
                description: 'Create simple digital drawings using creative tools.'
            },
            {
                id: 1014,
                subject: 'Watercolour Painting',
                professor: 'Omar Wilson',
                date: '2026-12-29',
                time: '5:00 PM - 6:00 PM',
                price: 70,
                image: 'image/Watercolour.svg',
                availableInventory: 4,
                rating: 5,
                description: 'Practise watercolour blending and painting techniques.'
            },
            {
                id: 1016,
                subject: 'Art of Calligraphy',
                professor: 'Arjun David',
                date: '2026-12-31',
                time: '5:00 PM - 6:00 PM',
                price: 60,
                image: 'image/Calligraphy.svg',
                availableInventory: 4,
                rating: 5,
                description: 'Learn beautiful handwriting and basic lettering styles.'
            }
        ],

        cart: [],
        orderPlaced: false,

        states: {
            DXB: 'Dubai',
            AUH: 'Abu Dhabi',
            SHJ: 'Sharjah',
            AJM: 'Ajman',
            RAK: 'Ras Al Khaimah'
        },

        order: {
            firstName: '',
            lastName: '',
            phone: '',
            address: '',
            city: '',
            state: '',
            zip: '',
            gift: 'Not a gift',
            sendGift: 'Send as a gift',
            dontSendGift: 'Not a gift',
            method: 'Home'
        }
    },

    methods: {
        addToCart: function (lesson) {
            if (this.canAddToCart(lesson)) {
                this.cart.push(lesson.id);
            }
        },

        removeFromCart: function (id) {
            var index = this.cart.indexOf(id);

            if (index > -1) {
                this.cart.splice(index, 1);
            }
        },

        showCheckout: function () {
            this.showProduct = this.showProduct ? false : true;
        },

        cartCount: function (id) {
            var count = 0;

            for (var i = 0; i < this.cart.length; i++) {
                if (this.cart[i] === id) {
                    count++;
                }
            }

            return count;
        },

        canAddToCart: function (lesson) {
            return lesson.availableInventory > this.cartCount(lesson.id);
        },

        itemsLeft: function (lesson) {
            return lesson.availableInventory - this.cartCount(lesson.id);
        },

        formatDate: function (iso) {
            return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        },

        submitForm: function () {
            if (!this.formValid || this.cart.length === 0) {
                return;
            }

            // Stock goes down only after checkout
            var items = this.cartLessons.slice();

            for (var i = 0; i < items.length; i++) {
                items[i].availableInventory -= this.cartCount(items[i].id);
            }

            this.cart = [];
            this.orderPlaced = true;

            alert('Order submitted!');
        },

        newOrder: function () {
            this.orderPlaced = false;
            this.showProduct = true;
        }
    },

    computed: {
        cartItemCount: function () {
            return this.cart.length;
        },

        cartTotal: function () {
            var total = 0;

            for (var i = 0; i < this.lessons.length; i++) {
                total += this.lessons[i].price * this.cartCount(this.lessons[i].id);
            }

            return total;
        },

        cartLessons: function () {   
            var self = this;

            return this.lessons.filter(function (l) {
                return self.cartCount(l.id) > 0;
            });
        },

        visibleLessons: function () {
            var self = this;
            var term = this.search.toLowerCase();

            var list = this.lessons.filter(function (l) {
                return (l.subject + ' ' + l.professor + ' ' + l.description)
                    .toLowerCase().indexOf(term) !== -1;
            });

            list.sort(function (a, b) {
                var x = a.subject;
                var y = b.subject;

                if (self.sortBy === 'price') {
                    x = a.price;
                    y = b.price;
                }
                else if (self.sortBy === 'availability') {
                    x = self.itemsLeft(a);
                    y = self.itemsLeft(b);
                }
                else if (self.sortBy === 'date') {
                    x = a.date;
                    y = b.date;
                }
                else if (self.sortBy === 'professor') {
                    x = a.professor;
                    y = b.professor;
                }
                else if (self.sortBy === 'location') {
                    x = 0;
                    y = 0;
                }

                if (x > y) {
                    return 1;
                }

                if (x < y) {
                    return -1;
                }

                return 0;
            });

            if (this.sortOrder === 'desc') {
                list.reverse();
            }

            return list;
        },

        firstNameOk: function () {
            return /^[A-Za-z][A-Za-z\s'-]*$/.test(this.order.firstName);
        },

        lastNameOk: function () {
            return /^[A-Za-z][A-Za-z\s'-]*$/.test(this.order.lastName);
        },

        phoneOk: function () {
            return /^\d{7,15}$/.test(String(this.order.phone));
        },

        formValid: function () {
            return this.firstNameOk && this.lastNameOk && this.phoneOk;
        }
    }
});
