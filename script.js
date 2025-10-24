// Supabase Configuration
        const SUPABASE_URL = 'https://jwocybvvbdbxwtdupjyd.supabase.co';
        const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3b2N5YnZ2YmRieHd0ZHVwanlkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3OTYzNTMsImV4cCI6MjA3NTM3MjM1M30.259KACHgBjGxlgXsYipG2-P9sDBuTpWdAM4DVOaBJTo';
        
        const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        
        console.log('Supabase initialized successfully');

        let currentUser = null;
        let selectedRole = '';
        let userData = null;
        
        // Map variables
        let donorMap, receiverMap, donateLocationMap;
        let donorMarker, receiverLocationMarker;
        let donationMarkers = [];
        let currentRoute = null;
        let locationWatchId = null;
        let isLocationEnabled = false;
        let realTimeUpdatesEnabled = false;
        let realTimeInterval = null;

        // Auth Form Management
        function showAuthForm(formType) {
            document.querySelectorAll('.auth-tab').forEach(tab => tab.classList.remove('active'));
            document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
            
            if (formType === 'signin') {
                document.querySelector('.auth-tab:nth-child(1)').classList.add('active');
                document.getElementById('signinForm').classList.add('active');
            } else {
                document.querySelector('.auth-tab:nth-child(2)').classList.add('active');
                document.getElementById('signupForm').classList.add('active');
            }
            
            hideError();
            hideSuccess();
        }

        function selectRole(role) {
            selectedRole = role;
            document.querySelectorAll('.role-btn').forEach(btn => btn.classList.remove('selected'));
            event.currentTarget.classList.add('selected');
        }

        function showError(message) {
            const errorElement = document.getElementById('errorMessage');
            errorElement.textContent = message;
            errorElement.style.display = 'block';
            setTimeout(hideError, 5000);
        }

        function hideError() {
            document.getElementById('errorMessage').style.display = 'none';
        }

        function showSuccess(message) {
            const successElement = document.getElementById('successMessage');
            successElement.textContent = message;
            successElement.style.display = 'block';
            setTimeout(hideSuccess, 5000);
        }

        function hideSuccess() {
            document.getElementById('successMessage').style.display = 'none';
        }

        // Sign Up Function
        document.getElementById('signupForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const name = document.getElementById('signupName').value.trim();
            const email = document.getElementById('signupEmail').value.trim();
            const password = document.getElementById('signupPassword').value;

            if (!name) {
                showError('Please enter your full name');
                return;
            }

            if (!email) {
                showError('Please enter your email address');
                return;
            }

            if (!password) {
                showError('Please enter a password');
                return;
            }

            if (!selectedRole) {
                showError('Please select your role (Donor or Receiver)');
                return;
            }

            const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            if (!passwordPattern.test(password)) {
                showError('Password must contain at least 8 characters, including uppercase, lowercase, number, and special character');
                return;
            }

            try {
                const submitBtn = e.target.querySelector('.submit-btn');
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
                
                const { data, error } = await supabase.auth.signUp({
                    email: email,
                    password: password,
                    options: {
                        data: {
                            name: name,
                            role: selectedRole
                        }
                    }
                });
                
                if (error) throw error;
                
                currentUser = data.user;
                
                showSuccess('Account created successfully! Welcome to FoodShareGlobal!');
                
                setTimeout(() => {
                    showDashboard(selectedRole);
                }, 2000);
                
            } catch (error) {
                console.error('Sign up error:', error);
                const submitBtn = document.querySelector('#signupForm .submit-btn');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
                
                if (error.message.includes('already registered')) {
                    showError('This email is already registered. Please sign in instead.');
                } else if (error.message.includes('password')) {
                    showError('Password is too weak. Please use a stronger password.');
                } else if (error.message.includes('email')) {
                    showError('Invalid email address. Please check your email.');
                } else if (error.message.includes('network')) {
                    showError('Network error. Please check your internet connection.');
                } else {
                    showError('Failed to create account: ' + error.message);
                }
            }
        });

        // Sign In Function
        document.getElementById('signinForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('signinEmail').value.trim();
            const password = document.getElementById('signinPassword').value;

            if (!email || !password) {
                showError('Please enter both email and password');
                return;
            }

            try {
                const submitBtn = e.target.querySelector('.submit-btn');
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';
                
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: email,
                    password: password
                });
                
                if (error) throw error;
                
                currentUser = data.user;
                
                userData = {
                    name: data.user.user_metadata.name,
                    email: data.user.email,
                    role: data.user.user_metadata.role
                };
                
                showDashboard(userData.role);
                
            } catch (error) {
                console.error('Sign in error:', error);
                const submitBtn = document.querySelector('#signinForm .submit-btn');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
                
                if (error.message.includes('Invalid login credentials')) {
                    showError('Invalid email or password. Please try again.');
                } else if (error.message.includes('Email not confirmed')) {
                    showError('Please confirm your email address before signing in.');
                } else if (error.message.includes('network')) {
                    showError('Network error. Please check your internet connection.');
                } else {
                    showError('Sign in failed: ' + error.message);
                }
            }
        });

        // Show appropriate dashboard
        function showDashboard(role) {
            document.getElementById('authScreen').style.display = 'none';
            document.getElementById('donorDashboard').style.display = 'none';
            document.getElementById('receiverDashboard').style.display = 'none';

            if (role === 'donor') {
                document.getElementById('donorDashboard').style.display = 'block';
                document.getElementById('donorName').textContent = userData.name || currentUser.email;
                document.getElementById('donorAvatar').textContent = (userData.name || 'D').charAt(0).toUpperCase();
                loadDonorDonations();
                initDonorMap();
                startExpirationMonitoring();
            } else if (role === 'receiver') {
                document.getElementById('receiverDashboard').style.display = 'block';
                document.getElementById('receiverName').textContent = userData.name || currentUser.email;
                document.getElementById('receiverAvatar').textContent = (userData.name || 'R').charAt(0).toUpperCase();
                loadAvailableDonations();
                initReceiverMap();
                startExpirationMonitoring();
            }
        }

        // Request location permission
        function requestLocationPermission() {
            if (!navigator.geolocation) {
                updateLocationStatus('Geolocation is not supported by this browser.', false);
                return;
            }

            updateLocationStatus('Requesting location access...', 'info');
            
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    isLocationEnabled = true;
                    updateLocationStatus('Location access granted! Loading donors near you...', true);
                    
                    if (userData.role === 'donor') {
                        initDonorMap();
                    } else if (userData.role === 'receiver') {
                        initReceiverMap();
                        loadDonationsOnMap();
                    }
                },
                (error) => {
                    isLocationEnabled = false;
                    let errorMessage = 'Location access denied. ';
                    
                    switch(error.code) {
                        case error.PERMISSION_DENIED:
                            errorMessage += 'Please enable location access in your browser settings to see donors near you.';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            errorMessage += 'Location information is unavailable.';
                            break;
                        case error.TIMEOUT:
                            errorMessage += 'Location request timed out.';
                            break;
                        default:
                            errorMessage += 'An unknown error occurred.';
                            break;
                    }
                    
                    updateLocationStatus(errorMessage, false);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                }
            );
        }

        // Update location status display
        function updateLocationStatus(message, isSuccess) {
            const statusElement = document.getElementById('locationStatus');
            
            if (!statusElement) return;
            
            statusElement.textContent = message;
            statusElement.className = 'location-status';
            
            if (isSuccess === true) {
                statusElement.classList.add('success');
            } else if (isSuccess === false) {
                statusElement.classList.add('error');
            }
            
            statusElement.style.display = 'block';
        }

        // Initialize donor map
        function initDonorMap() {
            if (donorMap) {
                donorMap.remove();
            }
            
            donorMap = L.map('donorMap').setView([40.7128, -74.0060], 12);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(donorMap);
            
            if (isLocationEnabled) {
                getCurrentLocation().then(location => {
                    donorMap.setView([location.lat, location.lng], 13);
                    
                    L.marker([location.lat, location.lng])
                        .addTo(donorMap)
                        .bindPopup('<b>Your Current Location</b>')
                        .openPopup();
                });
            }
            
            loadDonorLocationOnMap();
        }
        
        // Load donor's location on map based on their donations
        async function loadDonorLocationOnMap() {
            try {
                const { data: donations, error } = await supabase
                    .from('donations')
                    .select('*')
                    .eq('user_id', currentUser.id)
                    .order('created_at', { ascending: false })
                    .limit(1);
                
                if (error) throw error;
                
                if (donations && donations.length > 0) {
                    const latestDonation = donations[0];
                    if (latestDonation.location) {
                        const { lat, lng } = latestDonation.location;
                        
                        if (donorMarker) {
                            donorMap.removeLayer(donorMarker);
                        }
                        
                        donorMarker = L.marker([lat, lng]).addTo(donorMap)
                            .bindPopup(`
                                <b>Your Donation Location</b><br>
                                ${latestDonation.food_type} - ${latestDonation.quantity}<br>
                                ${latestDonation.food_description}
                            `)
                            .openPopup();
                        
                        donorMap.setView([lat, lng], 14);
                    }
                }
            } catch (error) {
                console.error('Error loading donor location:', error);
            }
        }

        // Initialize receiver map
        function initReceiverMap() {
            if (receiverMap) {
                receiverMap.remove();
            }
            
            receiverMap = L.map('receiverMap').setView([40.7128, -74.0060], 12);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(receiverMap);
            
            if (isLocationEnabled) {
                getCurrentLocation().then(location => {
                    receiverLocationMarker = L.marker([location.lat, location.lng])
                        .addTo(receiverMap)
                        .bindPopup('<b>Your Location</b>')
                        .openPopup();
                    
                    receiverMap.setView([location.lat, location.lng], 13);
                    
                    loadDonationsOnMap();
                });
            } else {
                loadDonationsOnMap();
            }
        }
        
        // Load donations on receiver map
        async function loadDonationsOnMap() {
            try {
                donationMarkers.forEach(marker => {
                    if (receiverMap && marker) {
                        receiverMap.removeLayer(marker);
                    }
                });
                donationMarkers = [];
                
                const { data: donations, error } = await supabase
                    .from('donations')
                    .select('*')
                    .eq('status', 'available')
                    .order('created_at', { ascending: false });
                
                if (error) throw error;
                
                if (!donations || donations.length === 0) {
                    const noDonorsElement = document.createElement('div');
                    noDonorsElement.className = 'no-donors';
                    noDonorsElement.innerHTML = `
                        <i class="fas fa-map-marker-alt"></i>
                        <h4>No Donors Available</h4>
                        <p>There are currently no food donations in your area.</p>
                        <p>Please check back later or try refreshing the page.</p>
                    `;
                    
                    document.getElementById('availableDonations').innerHTML = '';
                    document.getElementById('availableDonations').appendChild(noDonorsElement.cloneNode(true));
                    
                    if (document.getElementById('receiverMapView').style.display !== 'none') {
                        receiverMap.getContainer().parentNode.appendChild(noDonorsElement);
                    }
                    
                    return;
                }
                
                let donationsHTML = '';
                donations.forEach(donation => {
                    if (donation.location) {
                        const { lat, lng } = donation.location;
                        
                        const customIcon = L.divIcon({
                            className: 'custom-div-icon',
                            html: `<div style="background-color: #4CAF50; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">F</div>`,
                            iconSize: [30, 30],
                            iconAnchor: [15, 15]
                        });
                        
                        const marker = L.marker([lat, lng], { icon: customIcon })
                            .addTo(receiverMap)
                            .bindPopup(`
                                <div style="min-width: 200px;">
                                    <h4>${donation.food_type} - ${donation.quantity}</h4>
                                    <p>${donation.food_description}</p>
                                    <p><strong>Time Left:</strong> ${addExpirationCountdown(donation)}</p>
                                    <p><strong>Donor:</strong> ${donation.donor_name}</p>
                                    <button onclick="showDirections(${lat}, ${lng})" style="background: #4CAF50; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer; margin-top: 10px; width: 100%;">
                                        <i class="fas fa-directions"></i> Get Directions
                                    </button>
                                </div>
                            `);
                        
                        donationMarkers.push(marker);
                        
                        donationsHTML += `
                            <div class="donation-item" onclick="showDonationOnReceiverMap(${lat}, ${lng})">
                                <h5>${donation.food_type} - ${donation.quantity}</h5>
                                <p>${donation.food_description}</p>
                                <p><strong>Time Left:</strong> ${addExpirationCountdown(donation)}</p>
                                <p><strong>Donor:</strong> ${donation.donor_name}</p>
                                <small>Expires: ${new Date(donation.expiry_time).toLocaleString()}</small>
                            </div>
                        `;
                    }
                });
                
                document.getElementById('availableDonations').innerHTML = donationsHTML || 
                    '<p style="text-align: center; color: #666; padding: 20px;">No food donations available at the moment. Please check back later.</p>';
                    
            } catch (error) {
                console.error('Error loading donations on map:', error);
                document.getElementById('availableDonations').innerHTML = 
                    '<p style="text-align: center; color: #666; padding: 20px;">Error loading donations. Please try again.</p>';
            }
        }
        
        // Show directions from receiver to donor
        function showDirections(donorLat, donorLng) {
            if (!receiverLocationMarker) {
                alert('Please allow location access to get directions.');
                return;
            }
            
            const receiverLatLng = receiverLocationMarker.getLatLng();
            
            if (currentRoute) {
                receiverMap.removeLayer(currentRoute);
            }
            
            currentRoute = L.polyline([receiverLatLng, [donorLat, donorLng]], {
                color: '#4CAF50',
                weight: 5,
                opacity: 0.7,
                dashArray: '10, 10'
            }).addTo(receiverMap);
            
            const group = new L.featureGroup([receiverLocationMarker, L.marker([donorLat, donorLng])]);
            receiverMap.fitBounds(group.getBounds().pad(0.1));
            
            L.popup()
                .setLatLng([(receiverLatLng.lat + donorLat) / 2, (receiverLatLng.lng + donorLng) / 2])
                .setContent(`
                    <div style="text-align: center;">
                        <h4>Directions to Food Donation</h4>
                        <p>The blue line shows the path from your location to the donor.</p>
                    </div>
                `)
                .openOn(receiverMap);
        }

        // Toggle between map and list view for receiver
        function toggleMapView(view) {
            const mapViewBtn = document.getElementById('mapViewBtn');
            const listViewBtn = document.getElementById('listViewBtn');
            const mapView = document.getElementById('receiverMapView');
            const listView = document.getElementById('receiverListView');
            
            if (view === 'map') {
                mapViewBtn.classList.add('active');
                listViewBtn.classList.remove('active');
                mapView.style.display = 'block';
                listView.style.display = 'none';
            } else {
                mapViewBtn.classList.remove('active');
                listViewBtn.classList.add('active');
                mapView.style.display = 'none';
                listView.style.display = 'block';
                loadAvailableDonations();
            }
        }

        // Toggle real-time updates
        function toggleRealTimeUpdates() {
            const toggle = document.getElementById('realTimeToggle');
            const status = document.getElementById('realTimeStatus');
            
            realTimeUpdatesEnabled = toggle.checked;
            
            if (realTimeUpdatesEnabled) {
                status.textContent = 'On';
                status.style.color = '#4CAF50';
                startRealTimeUpdates();
            } else {
                status.textContent = 'Off';
                status.style.color = '#666';
                stopRealTimeUpdates();
            }
        }

        // Start real-time updates
        function startRealTimeUpdates() {
            if (realTimeInterval) {
                clearInterval(realTimeInterval);
            }
            
            // Update every 30 seconds
            realTimeInterval = setInterval(() => {
                if (userData.role === 'receiver') {
                    loadAvailableDonations();
                    if (document.getElementById('receiverMapView').style.display !== 'none') {
                        loadDonationsOnMap();
                    }
                } else if (userData.role === 'donor') {
                    loadDonorDonations();
                }
                
                // Check for expired donations
                checkAndExpireDonations();
                
                console.log('Real-time update performed');
            }, 30000);
        }

        // Stop real-time updates
        function stopRealTimeUpdates() {
            if (realTimeInterval) {
                clearInterval(realTimeInterval);
                realTimeInterval = null;
            }
        }

        // Load donor's donations
        async function loadDonorDonations() {
            try {
                const { data: donations, error } = await supabase
                    .from('donations')
                    .select('*')
                    .eq('user_id', currentUser.id)
                    .order('created_at', { ascending: false })
                    .limit(5);
                
                if (error) throw error;
                
                const donationsContainer = document.getElementById('donorDonations');
                
                if (!donations || donations.length === 0) {
                    donationsContainer.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No donations yet. Click the button below to make your first donation!</p>';
                    return;
                }
                
                let donationsHTML = '';
                donations.forEach(donation => {
                    const lat = donation.location?.lat || 40.7128;
                    const lng = donation.location?.lng || -74.0060;
                    
                    donationsHTML += `
                        <div class="donation-item" onclick="showDonationOnMap(${lat}, ${lng})">
                            <h5>${donation.food_type} - ${donation.quantity}</h5>
                            <p>${donation.food_description}</p>
                            <p><strong>Status:</strong> ${donation.status === 'expired' ? '<span style="color: #ff4444;">Expired</span>' : '<span style="color: #4CAF50;">Available</span>'}</p>
                            <small>Expires: ${new Date(donation.expiry_time).toLocaleString()}</small>
                        </div>
                    `;
                });
                
                donationsContainer.innerHTML = donationsHTML;
            } catch (error) {
                console.error('Error loading donations:', error);
                document.getElementById('donorDonations').innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Error loading donations</p>';
            }
        }

        // Show donation location on donor map
        function showDonationOnMap(lat, lng) {
            if (donorMap && donorMarker) {
                donorMap.setView([lat, lng], 15);
                donorMarker.openPopup();
            }
        }

        // Load available donations for receivers
        async function loadAvailableDonations() {
            try {
                console.log('Loading available donations...');
                
                const { data: donations, error } = await supabase
                    .from('donations')
                    .select('*')
                    .eq('status', 'available')
                    .order('created_at', { ascending: false })
                    .limit(10);
                
                if (error) throw error;
                
                const donationsContainer = document.getElementById('availableDonations');
                
                console.log('Found', donations ? donations.length : 0, 'donations');
                
                if (!donations || donations.length === 0) {
                    donationsContainer.innerHTML = `
                        <div class="no-donors">
                            <i class="fas fa-map-marker-alt"></i>
                            <h4>No Donors Available</h4>
                            <p>There are currently no food donations in your area.</p>
                            <p>Please check back later or try refreshing the page.</p>
                        </div>
                    `;
                    return;
                }
                
                let donationsHTML = '';
                let validDonations = 0;
                
                donations.forEach(donation => {
                    console.log('Processing donation:', donation);
                    
                    if (donation.location && 
                        typeof donation.location.lat === 'number' && 
                        typeof donation.location.lng === 'number') {
                        
                        donationsHTML += `
                            <div class="donation-item" onclick="showDonationOnReceiverMap(${donation.location.lat}, ${donation.location.lng})">
                                <h5>${donation.food_type} - ${donation.quantity}</h5>
                                <p>${donation.food_description}</p>
                                <p><strong>Time Left:</strong> ${addExpirationCountdown(donation)}</p>
                                <p><strong>Donor:</strong> ${donation.donor_name}</p>
                                <small>Expires: ${new Date(donation.expiry_time).toLocaleString()}</small>
                            </div>
                        `;
                        validDonations++;
                    } else {
                        console.log('Skipping donation - invalid location:', donation);
                    }
                });
                
                console.log('Valid donations found:', validDonations);
                
                if (validDonations === 0) {
                    donationsContainer.innerHTML = `
                        <div class="no-donors">
                            <i class="fas fa-map-marker-alt"></i>
                            <h4>No Valid Donations</h4>
                            <p>There are donations but they don't have valid locations.</p>
                            <p>Please check back later.</p>
                        </div>
                    `;
                } else {
                    donationsContainer.innerHTML = donationsHTML;
                }
                
            } catch (error) {
                console.error('Error loading available donations:', error);
                document.getElementById('availableDonations').innerHTML = 
                    '<p style="text-align: center; color: #666; padding: 20px;">Error loading donations. Please try again.</p>';
            }
        }
          
        // Show donation on receiver map from list view
        function showDonationOnReceiverMap(lat, lng) {
            toggleMapView('map');
            
            setTimeout(() => {
                donationMarkers.forEach(marker => {
                    const markerLatLng = marker.getLatLng();
                    if (Math.abs(markerLatLng.lat - lat) < 0.001 && Math.abs(markerLatLng.lng - lng) < 0.001) {
                        receiverMap.setView([lat, lng], 15);
                        marker.openPopup();
                    }
                });
            }, 300);
        }

        // Donate Food Functions
        function openDonateModal() {
            const now = new Date();
            const localDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            document.getElementById('expiryTime').min = localDateTime;
            
            const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
            const tomorrowLocal = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            document.getElementById('expiryTime').value = tomorrowLocal;
            
            initDonateLocationMap();
            
            document.getElementById('donateModal').style.display = 'flex';
            
            // Add expiry time validation
            document.getElementById('expiryTime').addEventListener('change', validateExpiryTime);
        }

        // Validate expiry time
        function validateExpiryTime() {
            const expiryTimeInput = document.getElementById('expiryTime');
            const selectedTime = new Date(expiryTimeInput.value);
            const now = new Date();
            const timeDiff = selectedTime.getTime() - now.getTime();
            const hoursDiff = timeDiff / (1000 * 60 * 60);
            
            let warningElement = document.getElementById('expiryWarning');
            if (!warningElement) {
                warningElement = document.createElement('div');
                warningElement.id = 'expiryWarning';
                expiryTimeInput.parentNode.appendChild(warningElement);
            }
            
            if (hoursDiff < 1) {
                warningElement.className = 'expiry-warning';
                warningElement.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Warning: Food expires in less than 1 hour';
            } else if (hoursDiff < 24) {
                warningElement.className = 'expiry-warning';
                warningElement.innerHTML = `<i class="fas fa-info-circle"></i> Food will expire in ${Math.floor(hoursDiff)} hours`;
            } else {
                warningElement.className = 'expiry-success';
                warningElement.innerHTML = '<i class="fas fa-check-circle"></i> Good expiration time';
            }
        }

        // Initialize map for donation location in modal
        function initDonateLocationMap() {
            if (donateLocationMap) {
                donateLocationMap.remove();
            }
            
            donateLocationMap = L.map('donateLocationMap').setView([40.7128, -74.0060], 12);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(donateLocationMap);
            
            getCurrentLocation().then(location => {
                donateLocationMap.setView([location.lat, location.lng], 14);
                
                L.marker([location.lat, location.lng])
                    .addTo(donateLocationMap)
                    .bindPopup('<b>Your Current Location</b><br>This is where receivers will pick up the food.')
                    .openPopup();
                    
                const statusElement = document.getElementById('donateLocationStatus');
                if (statusElement) {
                    statusElement.textContent = 'Location found! Your donation will be shown at this location.';
                    statusElement.className = 'location-status success';
                    statusElement.style.display = 'block';
                }
            }).catch(error => {
                const statusElement = document.getElementById('donateLocationStatus');
                if (statusElement) {
                    statusElement.textContent = 'Unable to get your location. Please enable location services.';
                    statusElement.className = 'location-status error';
                    statusElement.style.display = 'block';
                }
            });
        }

        function closeDonateModal() {
            document.getElementById('donateModal').style.display = 'none';
            document.getElementById('donateForm').reset();
            
            const statusElement = document.getElementById('donateLocationStatus');
            if (statusElement) {
                statusElement.style.display = 'none';
            }
            
            const warningElement = document.getElementById('expiryWarning');
            if (warningElement) {
                warningElement.remove();
            }
        }

        // ✅ FIXED: Donation creation with correct user_id field
        document.getElementById('donateForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const foodType = document.getElementById('foodType').value;
            const foodDescription = document.getElementById('foodDescription').value.trim();
            const quantity = document.getElementById('quantity').value;
            const expiryTime = document.getElementById('expiryTime').value;

            if (!foodType || !foodDescription || !quantity || !expiryTime) {
                alert('Please fill all fields');
                return;
            }

            try {
                const submitBtn = e.target.querySelector('.submit-btn');
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sharing Food...';
                
                const location = await getCurrentLocation();
                const expiryDate = new Date(expiryTime);
                
                // ✅ CORRECTED: Using user_id instead of donor_id
                const donationData = {
                    user_id: currentUser.id,  // ✅ FIXED: Changed from donor_id to user_id
                    donor_name: userData.name || currentUser.email,
                    food_type: foodType,
                    food_description: foodDescription,
                    quantity: quantity,
                    location: location,
                    expiry_time: expiryDate.toISOString(),
                    status: 'available'
                };

                console.log('Inserting donation:', donationData);

                const { data, error } = await supabase
                    .from('donations')
                    .insert([donationData])
                    .select();

                if (error) {
                    console.error('Supabase error:', error);
                    throw error;
                }

                showSuccess('Thank you! Your food donation has been listed successfully!');
                closeDonateModal();
                
                if (userData.role === 'donor') {
                    loadDonorDonations();
                    loadDonorLocationOnMap();
                }
                
                setTimeout(() => {
                    loadAvailableDonations();
                    if (receiverMap) loadDonationsOnMap();
                }, 1000);

            } catch (error) {
                console.error('Error creating donation:', error);
                alert('Error creating donation: ' + error.message);
            } finally {
                const submitBtn = document.querySelector('#donateForm .submit-btn');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = '<i class="fas fa-share-alt"></i> Share Food';
                }
            }
        });

        // Get current location
        async function getCurrentLocation() {
            return new Promise((resolve, reject) => {
                if (!navigator.geolocation) {
                    console.log('Geolocation is not supported by this browser.');
                    resolve({
                        lat: 40.7128,
                        lng: -74.0060,
                        address: "Default location (geolocation not supported)"
                    });
                    return;
                }

                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        resolve({
                            lat: position.coords.latitude,
                            lng: position.coords.longitude,
                            address: "User's current location"
                        });
                    },
                    (error) => {
                        console.log('Geolocation error:', error);
                        resolve({
                            lat: 40.7128 + (Math.random() - 0.5) * 0.1,
                            lng: -74.0060 + (Math.random() - 0.5) * 0.1,
                            address: "Approximate location (geolocation failed)"
                        });
                    },
                    {
                        timeout: 10000,
                        maximumAge: 600000,
                        enableHighAccuracy: false
                    }
                );
            });
        }

        // Add expiration countdown display
        function addExpirationCountdown(donation) {
            const expiryTime = new Date(donation.expiry_time).getTime();
            const now = new Date().getTime();
            const timeLeft = expiryTime - now;
            
            if (timeLeft <= 0) {
                return '<span class="expiry-countdown" style="background: #ff4444; color: white;">Expired</span>';
            }
            
            const hoursLeft = Math.floor(timeLeft / (1000 * 60 * 60));
            const minutesLeft = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            
            if (hoursLeft > 24) {
                const days = Math.floor(hoursLeft / 24);
                return `<span class="expiry-countdown" style="background: #4CAF50; color: white;">${days} day${days > 1 ? 's' : ''} left</span>`;
            } else if (hoursLeft > 0) {
                return `<span class="expiry-countdown" style="background: #FF9800; color: white;">${hoursLeft}h ${minutesLeft}m left</span>`;
            } else {
                return `<span class="expiry-countdown" style="background: #ff4444; color: white;">${minutesLeft}m left</span>`;
            }
        }

        // Automatic expiration check function
        async function checkAndExpireDonations() {
            try {
                const now = new Date().toISOString();
                
                const { data: expiredDonations, error } = await supabase
                    .from('donations')
                    .update({ 
                        status: 'expired'
                    })
                    .lt('expiry_time', now)
                    .eq('status', 'available')
                    .select();

                if (error) throw error;

                if (expiredDonations && expiredDonations.length > 0) {
                    console.log(`Auto-expired ${expiredDonations.length} donations`);
                    // Remove expired donations from maps in real-time
                    removeExpiredDonationsFromMap(expiredDonations);
                    
                    // Refresh the view
                    if (userData.role === 'receiver') {
                        loadAvailableDonations();
                        if (document.getElementById('receiverMapView').style.display !== 'none') {
                            loadDonationsOnMap();
                        }
                    } else if (userData.role === 'donor') {
                        loadDonorDonations();
                    }
                }
                
                return expiredDonations;
            } catch (error) {
                console.error('Error expiring donations:', error);
            }
        }

        // Remove expired donations from the map
        function removeExpiredDonationsFromMap(expiredDonations) {
            expiredDonations.forEach(donation => {
                if (donation.location) {
                    // Find and remove the marker from receiver map
                    donationMarkers = donationMarkers.filter(marker => {
                        const markerLatLng = marker.getLatLng();
                        const donationLat = donation.location.lat;
                        const donationLng = donation.location.lng;
                        
                        if (Math.abs(markerLatLng.lat - donationLat) < 0.001 && 
                            Math.abs(markerLatLng.lng - donationLng) < 0.001) {
                            if (receiverMap) receiverMap.removeLayer(marker);
                            return false;
                        }
                        return true;
                    });
                }
            });
        }

        // Start expiration monitoring
        function startExpirationMonitoring() {
            // Check every minute for expired donations
            setInterval(checkAndExpireDonations, 60000);
            
            // Also check when page loads
            checkAndExpireDonations();
        }

        // Sign out function
        async function signOut() {
            // Stop real-time updates
            stopRealTimeUpdates();
            
            const { error } = await supabase.auth.signOut();
            if (error) {
                console.error('Sign out error:', error);
                showError('Error signing out: ' + error.message);
            } else {
                showSuccess('Signed out successfully!');
                resetAuthUI();
            }
        }

        // Auth state listener
        supabase.auth.onAuthStateChange((event, session) => {
            if (session && session.user) {
                console.log('User signed in:', session.user.email);
                currentUser = session.user;
                userData = {
                    name: session.user.user_metadata.name,
                    email: session.user.email,
                    role: session.user.user_metadata.role
                };
                console.log('User data loaded:', userData);
                showDashboard(userData.role);
            } else {
                console.log('No user signed in');
                resetAuthUI();
            }
        });

        // Reset authentication UI
        function resetAuthUI() {
            document.getElementById('authScreen').style.display = 'flex';
            document.getElementById('donorDashboard').style.display = 'none';
            document.getElementById('receiverDashboard').style.display = 'none';
            
            document.getElementById('signupForm').reset();
            document.getElementById('signinForm').reset();
            selectedRole = '';
            document.querySelectorAll('.role-btn').forEach(btn => btn.classList.remove('selected'));
            
            hideError();
            hideSuccess();
            
            isLocationEnabled = false;
            if (locationWatchId) {
                navigator.geolocation.clearWatch(locationWatchId);
                locationWatchId = null;
            }
            
            // Reset real-time updates
            realTimeUpdatesEnabled = false;
            document.getElementById('realTimeToggle').checked = false;
            document.getElementById('realTimeStatus').textContent = 'Off';
            document.getElementById('realTimeStatus').style.color = '#666';
            stopRealTimeUpdates();
        }

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('donateModal');
            if (e.target === modal) {
                closeDonateModal();
            }
        });

        // Password validation with real-time feedback
        document.getElementById('signupPassword').addEventListener('input', function() {
            const password = this.value;
            const pattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            
            if (!pattern.test(password)) {
                this.style.borderColor = '#ff4444';
                this.title = 'Password must contain: 8+ characters, uppercase, lowercase, number, special character';
            } else {
                this.style.borderColor = '#4CAF50';
                this.title = 'Password meets requirements';
            }
        });

        // Initialize the app
        document.addEventListener('DOMContentLoaded', function() {
            console.log('FoodShareGlobal initialized with Supabase');
            
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    () => {
                        isLocationEnabled = true;
                        console.log('Location access already granted');
                    },
                    () => {
                        isLocationEnabled = false;
                        console.log('Location access not granted');
                    }
                );
            }
        });