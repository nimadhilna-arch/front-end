var webstore = new Vue({
    el: '#app',

    data: {
        sitename: 'Middlesex Skills Workshops',

        // Your Render back-end address. No slash at the end.
        api: 'https://YOUR-APP-NAME.onrender.com',

        showLessons: true,
        loading: false,
        sending: false,
        errorMessage: '',

        lessons: [],
        teachers: [],
        cart: [],
        orderPlaced: false,

        search: '',
        teacherId: '',
        sortBy: 'topic',
        sortOrder: 'asc',

        order: {
            firstName: '',
            lastName: '',
            phone: '',
            gift: 'Not a gift',
            method: 'Home'
        }
    },

    created: function () {
        this.loadLessons();
        this.loadTeachers();
    },

    methods: {
        loadLessons: function () {
            var self = this;

            this.loading = true;
            this.errorMessage = '';

            fetch(this.api + '/collection/lessons')
                .then(function (response) {
                    if (!response.ok) {
                        throw new Error('Server returned status ' + response.status + '.');
                    }
                    return response.json();
                })
                .then(function (data) {
                    self.lessons = data;
                    self.loading = false;
                })
                .catch(function (error) {
                    self.errorMessage = 'Could not load lessons. ' + error.message;
                    self.loading = false;
                });
        },

        loadTeachers: function () {
            var self = this;

            fetch(this.api + '/collection/teachers')
                .then(function (response) {
                    return response.json();
                })
                .then(function (data) {
                    self.teachers = Array.isArray(data) ? data : [];
                })
                .catch(function () {
                    // Teachers are optional, so the lessons still work without them
                    self.teachers = [];
                });
        },

        searchLessons: function (event) {
            this.search = event.target.value;
        },

        chooseTeacher: function () {
            // The shown computed property reads teacherId, so the list updates by itself
        },

        togglePage: function () {
            this.showLessons = !this.showLessons;
            this.errorMessage = '';

            if (this.showLessons) {
                this.orderPlaced = false;
            }
        },

        cartCount: function (id) {
            return this.cart.filter(function (x) {
                return x === id;
            }).length;
        },

        spacesLeft: function (lesson) {
            return lesson.spaces - this.cartCount(lesson.id);
        },

        addToCart: function (lesson) {
            if (this.spacesLeft(lesson) > 0) {
                this.cart.push(lesson.id);
            }
        },

        removeFromCart: function (id) {
            this.cart = this.cart.filter(function (x) {
                return x !== id;
            });
        },

        checkout: function () {
            var self = this;

            if (!this.formValid || this.cart.length === 0 || this.sending) {
                return;
            }

            this.sending = true;
            this.errorMessage = '';

            var order = {
                firstName: this.order.firstName,
                lastName: this.order.lastName,
                phone: this.order.phone,
                gift: this.order.gift,
                method: this.order.method,
                lessons: this.cartLessons.map(function (lesson) {
                    return {
                        id: lesson.id,
                        topic: lesson.topic,
                        quantity: self.cartCount(lesson.id)
                    };
                })
            };

            // Step 1: save the order
            fetch(this.api + '/collection/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(order)
            })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error('The order could not be saved.');
                }

                // Step 2: lower the spaces on the server for each lesson bought
                var updates = self.cartLessons.map(function (lesson) {
                    return fetch(self.api + '/collection/lessons/' + lesson.id, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ spaces: self.spacesLeft(lesson) })
                    });
                });

                return Promise.all(updates);
            })
            .then(function () {
                self.cart = [];
                self.orderPlaced = true;
                self.sending = false;
                self.loadLessons();
            })
            .catch(function (error) {
                self.errorMessage = error.message;
                self.sending = false;
            });
        }
    },

    computed: {
        teacherName: function () {
            var self = this;

            var teacher = this.teachers.find(function (t) {
                return t.id === self.teacherId;
            });

            return teacher ? teacher.firstName + ' ' + teacher.lastName : '';
        },

        shown: function () {
            var self = this;
            var term = this.search.trim().toLowerCase();
            var name = this.teacherName;

            return this.lessons.filter(function (lesson) {
                var text = [lesson.topic, lesson.location, lesson.price, self.spacesLeft(lesson)]
                    .join(' ')
                    .toLowerCase();

                var matchesSearch = text.indexOf(term) !== -1;
                var matchesTeacher = name === '' || lesson.teacher === name;

                return matchesSearch && matchesTeacher;
            });
        },

        sortedLessons: function () {
            var self = this;
            var key = this.sortBy;
            var direction = this.sortOrder === 'desc' ? -1 : 1;

            return this.shown.slice().sort(function (a, b) {
                var x = a.topic;
                var y = b.topic;

                if (key === 'price') {
                    x = a.price;
                    y = b.price;
                } else if (key === 'space') {
                    x = self.spacesLeft(a);
                    y = self.spacesLeft(b);
                } else if (key === 'location') {
                    x = a.location;
                    y = b.location;
                }

                if (x < y) {
                    return -1 * direction;
                }
                if (x > y) {
                    return 1 * direction;
                }
                return 0;
            });
        },

        cartLessons: function () {
            var self = this;

            return this.lessons.filter(function (lesson) {
                return self.cartCount(lesson.id) > 0;
            });
        },

        cartTotal: function () {
            var self = this;

            return this.cartLessons.reduce(function (total, lesson) {
                return total + lesson.price * self.cartCount(lesson.id);
            }, 0);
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
