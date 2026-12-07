// The address of the back end.
// After you deploy on Render, replace it with your own link (no / at the end).
var API = 'http://localhost:3000';

var webstore = new Vue({
    el: '#app',

    data: {
        sitename: 'Middlesex Skills Workshops',
        api: API,

        showLessons: true,      // true = lessons page, false = cart page
        loading: true,
        errorMessage: '',

        lessons: [],            // every lesson in the database
        shown: [],              // the lessons on screen (after a search or teacher filter)
        teachers: [],
        cart: [],               // lesson ids, e.g. [1001, 1001, 1004]

        search: '',
        teacherId: '',
        sortBy: 'topic',
        sortOrder: 'asc',

        order: { firstName: '', lastName: '', phone: '' },
        sending: false,
        orderPlaced: false
    },

    // Vue runs this automatically when the page opens
    created: function () {
        this.loadLessons();
        this.loadTeachers();
    },

    methods: {
        // ---------- FETCH ----------

        // Every request goes through here: send it, check it worked, read the JSON
        request: function (path, options) {
            return fetch(API + path, options).then(function (res) {
                if (!res.ok) {
                    throw new Error('Server answered ' + res.status);
                }
                return res.json();
            });
        },

        // GET all the lessons
        loadLessons: function () {
            var self = this;
            this.loading = true;
            this.errorMessage = '';

            return this.request('/lessons')
                .then(function (data) {
                    self.lessons = data;
                    self.shown = data;
                    self.search = '';
                    self.teacherId = '';
                })
                .catch(function () {
                    self.errorMessage = 'Could not load the lessons. Please try again.';
                })
                .then(function () {
                    self.loading = false;
                });
        },

        // GET all the teachers for the drop-down
        loadTeachers: function () {
            var self = this;
            this.request('/teachers')
                .then(function (data) { self.teachers = data; })
                .catch(function (err) { console.log(err); });
        },

        // CHALLENGE: runs on every letter typed, the back end does the searching
        searchLessons: function (event) {
            this.search = event.target.value;
            this.teacherId = '';
            this.showResults('/search?q=' + encodeURIComponent(this.search));
        },

        // CHALLENGE: runs when a teacher is chosen
        chooseTeacher: function () {
            this.search = '';
            if (this.teacherId === '') {
                this.showResults('/lessons');
            } else {
                this.showResults('/teachers/' + this.teacherId + '/lessons');
            }
        },

        showResults: function (path) {
            var self = this;
            this.latestPath = path;
            this.request(path)
                .then(function (data) {
                    // ignore an old answer that arrives late
                    if (self.latestPath === path) {
                        self.shown = data;
                        self.errorMessage = '';
                    }
                })
                .catch(function () {
                    self.errorMessage = 'Could not reach the server. Please try again.';
                });
        },

        // POST the order, then PUT the new space of each lesson
        checkout: function () {
            var self = this;
            if (!this.formValid || this.cart.length === 0 || this.sending) {
                return;
            }
            this.sending = true;
            this.errorMessage = '';

            var items = this.cartLessons;
            var newOrder = {
                name: this.order.firstName + ' ' + this.order.lastName,
                phone: this.order.phone,
                lessonIDs: items.map(function (lesson) { return lesson.id; }),
                spaces: items.map(function (lesson) {
                    return { lessonId: lesson.id, space: self.cartCount(lesson.id) };
                })
            };

            this.request('/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newOrder)
            })
                .then(function () {
                    // one PUT for each different lesson; Promise.all waits for all of them
                    return Promise.all(items.map(function (lesson) {
                        return self.updateSpace(lesson.id, self.spacesLeft(lesson));
                    }));
                })
                .then(function () {
                    self.cart = [];
                    self.orderPlaced = true;
                    return self.loadLessons();
                })
                .catch(function () {
                    self.errorMessage = 'The order could not be completed. Please try again.';
                })
                .then(function () {
                    self.sending = false;
                });
        },

        // PUT: set the space of one lesson to a new number
        updateSpace: function (id, newSpace) {
            return this.request('/lessons/' + id, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ space: newSpace })
            });
        },

        // ---------- CART ----------

        addToCart: function (lesson) {
            if (this.spacesLeft(lesson) > 0) {
                this.cart.push(lesson.id);
            }
        },

        removeFromCart: function (id) {
            var index = this.cart.indexOf(id);
            if (index > -1) {
                this.cart.splice(index, 1);
            }
        },

        // how many times one lesson is in the cart
        cartCount: function (id) {
            return this.cart.filter(function (cartId) { return cartId === id; }).length;
        },

        // spaces in the database minus the ones in my cart
        spacesLeft: function (lesson) {
            return lesson.space - this.cartCount(lesson.id);
        },

        // switch between the lessons page and the cart page
        togglePage: function () {
            this.showLessons = !this.showLessons;
            this.errorMessage = '';
            if (this.orderPlaced) {
                this.orderPlaced = false;
                this.order = { firstName: '', lastName: '', phone: '' };
            }
            window.scrollTo(0, 0);
        }
    },

    computed: {
        cartLessons: function () {
            var self = this;
            return this.lessons.filter(function (lesson) {
                return self.cartCount(lesson.id) > 0;
            });
        },

        cartTotal: function () {
            var total = 0;
            for (var i = 0; i < this.cartLessons.length; i++) {
                total += this.cartLessons[i].price * this.cartCount(this.cartLessons[i].id);
            }
            return total;
        },

        sortedLessons: function () {
            var self = this;

            // slice() makes a copy, so the original list is not changed
            var list = this.shown.slice().sort(function (a, b) {
                var x = a[self.sortBy];
                var y = b[self.sortBy];

                if (self.sortBy === 'space') {
                    x = self.spacesLeft(a);
                    y = self.spacesLeft(b);
                }

                if (x > y) { return 1; }
                if (x < y) { return -1; }
                return 0;
            });

            if (this.sortOrder === 'desc') {
                list.reverse();
            }
            return list;
        },

        // ---------- FORM CHECKS (regular expressions) ----------

        // ^ start, [A-Za-z] a letter, + one or more, $ end
        firstNameOk: function () {
            return /^[A-Za-z]+$/.test(this.order.firstName);
        },

        lastNameOk: function () {
            return /^[A-Za-z]+$/.test(this.order.lastName);
        },

        // 7 to 15 numbers and nothing else
        phoneOk: function () {
            return /^[0-9]{7,15}$/.test(this.order.phone);
        },

        formValid: function () {
            return this.firstNameOk && this.lastNameOk && this.phoneOk;
        }
    }
});