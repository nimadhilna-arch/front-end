var webstore = new Vue({
    el: '#app',

    data: {
        sitename: 'Middlesex Skills Workshops',

        // Back-end address. No slash at the end.
        // Testing on my laptop: http://localhost:3000
        // Before submitting: change this to my real Render link
        api: 'http://localhost:3000',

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
        searchIds: null,    // lesson ids found by /search (null = no search)
        teacherIds: null,   // lesson ids of the chosen teacher (null = all teachers)
        sortBy: 'topic',
        sortOrder: 'asc',

        order: {
            firstName: '',
            lastName: '',
            phone: '',
            address: '',
            city: '',
            state: '',
            zip: '',
            gift: 'Not a gift',
            method: 'Home'
        },

        // Choices for the Emirate dropdown
        states: {
            DXB: 'Dubai',
            AUH: 'Abu Dhabi',
            SHJ: 'Sharjah',
            AJM: 'Ajman',
            RAK: 'Ras Al Khaimah'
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

            fetch(this.api + '/lessons')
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

            fetch(this.api + '/teachers')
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

        // Runs on every key press in the search box
        searchLessons: function (event) {
            this.search = event.target.value;
            this.runSearch();
        },

        // Asks the back end which lessons match the search text
        runSearch: function () {
            var self = this;
            var term = this.search;

            this.errorMessage = '';

            if (term.trim() === '') {
                this.searchIds = null;
                return;
            }

            this.getIds('/search?q=' + encodeURIComponent(term))
                .then(function (ids) {
                    // Ignore an old reply if the user has typed something new
                    if (term === self.search) {
                        self.searchIds = ids;
                    }
                })
                .catch(function () {
                    self.errorMessage = 'Search is not working. Is the server running?';
                });
        },

        // Asks the back end which lessons the chosen teacher teaches
        chooseTeacher: function () {
            var self = this;
            var id = this.teacherId;

            this.errorMessage = '';

            if (id === '') {
                this.teacherIds = null;
                return;
            }

            this.getIds('/teachers/' + id + '/lessons')
                .then(function (ids) {
                    if (id === self.teacherId) {
                        self.teacherIds = ids;
                    }
                })
                .catch(function () {
                    self.errorMessage = 'Could not load the lessons of this teacher.';
                });
        },

        // Fetches a list of lessons and returns only their ids
        getIds: function (url) {
            return fetch(this.api + url)
                .then(function (response) {
                    if (!response.ok) {
                        throw new Error('Server returned status ' + response.status + '.');
                    }
                    return response.json();
                })
                .then(function (data) {
                    return data.map(function (lesson) {
                        return lesson.id;
                    });
                });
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
            return lesson.space - this.cartCount(lesson.id);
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

            // These names must match what server.js reads from req.body
            var order = {
                name: this.order.firstName + ' ' + this.order.lastName,
                phone: this.order.phone,
                address: this.order.address,
                city: this.order.city,
                state: this.order.state,
                zip: this.order.zip,
                gift: this.order.gift,
                method: this.order.method,
                lessonIDs: this.cartLessons.map(function (lesson) {
                    return lesson.id;
                }),
                spaces: this.cartLessons.map(function (lesson) {
                    return { lessonId: lesson.id, space: self.cartCount(lesson.id) };
                })
            };

            // Step 1: save the order
            fetch(this.api + '/orders', {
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
                    return fetch(self.api + '/lessons/' + lesson.id, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ space: self.spacesLeft(lesson) })
                    }).then(function (response) {
                        if (!response.ok) {
                            throw new Error('Order saved, but the spaces could not be updated.');
                        }
                    });
                });

                return Promise.all(updates);
            })
            .then(function () {
                self.cart = [];
                self.search = '';
                self.searchIds = null;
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
        // Lessons that match both the search and the chosen teacher
        shown: function () {
            var self = this;

            return this.lessons.filter(function (lesson) {
                var matchesSearch = self.searchIds === null || self.searchIds.includes(lesson.id);
                var matchesTeacher = self.teacherIds === null || self.teacherIds.includes(lesson.id);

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