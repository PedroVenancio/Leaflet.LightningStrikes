/**
 * Leaflet.LightningStrikes
 * A Leaflet control to display lightning strike data (IPMA) with time‑based filtering.
 * Based on Leaflet.Rainviewer by mwasil.
 * 
 * @author Pedro Venâncio
 * @license MIT
 */

L.Control.LightningStrikes = L.Control.extend({
    options: {
        position: 'bottomleft',
        nextButtonText: '>',
        playStopButtonText: 'Play/Stop',
        prevButtonText: '<',
        positionSliderLabelText: "Interval:",
        opacitySliderLabelText: "Opacity:",
        animationInterval: 500,
        markerOpacity: 0.9,
        // Data source
        apiUrl: 'https://api.ipma.pt/public-data/dea/dea_last_24h.geojson',
        timeStepMinutes: 30,
        maxHistoryHours: 24,
        // Custom icons (URLs and dimensions)
        iconIntraUrl: null,
        iconIntraSize: [12, 12],
        iconIntraAnchor: [6, 6],
        iconIntraPopupAnchor: [-3, -5],
        iconSoloUrl: null,
        iconSoloSize: [12, 12],
        iconSoloAnchor: [6, 6],
        iconSoloPopupAnchor: [-3, -5],
        attribution: '&copy; <a href="https://www.ipma.pt/pt/otempo/obs.dea/" target="_blank">IPMA</a>',
        buttonTitle: 'Show lightning strikes'
    },

    onAdd: function (map) {
        this.timeSlots = [];
        this.allFeatures = [];
        this.markerLayer = L.layerGroup();
        this.currentSlotIndex = 0;
        this.animationTimer = false;
        this.active = false;
        this._map = map;

        this._createIcons();

        this.container = L.DomUtil.create('div', 'leaflet-control-lightningstrikes leaflet-bar leaflet-control');
        this.link = L.DomUtil.create('a', 'leaflet-control-lightningstrikes-button leaflet-bar-part', this.container);
        this.link.href = '#';
        this.link.title = this.options.buttonTitle;
        L.DomEvent.on(this.link, 'click', this.load, this);
        return this.container;
    },

    _createIcons: function () {
        if (this.options.iconIntraUrl) {
            this.iconIntra = L.icon({
                iconUrl: this.options.iconIntraUrl,
                iconSize: this.options.iconIntraSize,
                iconAnchor: this.options.iconIntraAnchor,
                popupAnchor: this.options.iconIntraPopupAnchor
            });
        } else {
            this.iconIntra = null;
        }

        if (this.options.iconSoloUrl) {
            this.iconSolo = L.icon({
                iconUrl: this.options.iconSoloUrl,
                iconSize: this.options.iconSoloSize,
                iconAnchor: this.options.iconSoloAnchor,
                popupAnchor: this.options.iconSoloPopupAnchor
            });
        } else {
            this.iconSolo = null;
        }
    },

    load: function (e) {
        L.DomEvent.preventDefault(e);
        if (this.active) return;

        L.DomUtil.addClass(this.container, 'leaflet-control-lightningstrikes-active');
        this.active = true;

        // Add attribution to map
        this._map.attributionControl.addAttribution(this.options.attribution);

        this._buildUI();
        this._generateTimeSlots();
        this._fetchData()
            .then(features => {
                this.allFeatures = features;
                this._finalizeLoad();
            })
            .catch(error => {
                console.error('Error loading lightning data:', error);
                alert('Could not load lightning strike data.');
                this.unload();
            });

        L.DomEvent.disableClickPropagation(this.controlContainer);
    },

    _buildUI: function () {
        this.controlContainer = L.DomUtil.create('div', 'leaflet-control-lightningstrikes-container', this.container);

        this.prevButton = L.DomUtil.create('input', 'leaflet-control-lightningstrikes-prev leaflet-bar-part btn', this.controlContainer);
        this.prevButton.type = "button";
        this.prevButton.value = this.options.prevButtonText;
        L.DomEvent.on(this.prevButton, 'click', this._prev, this);
        L.DomEvent.disableClickPropagation(this.prevButton);

        this.startstopButton = L.DomUtil.create('input', 'leaflet-control-lightningstrikes-startstop leaflet-bar-part btn', this.controlContainer);
        this.startstopButton.type = "button";
        this.startstopButton.value = this.options.playStopButtonText;
        L.DomEvent.on(this.startstopButton, 'click', this._playStop, this);
        L.DomEvent.disableClickPropagation(this.startstopButton);

        this.nextButton = L.DomUtil.create('input', 'leaflet-control-lightningstrikes-next leaflet-bar-part btn', this.controlContainer);
        this.nextButton.type = "button";
        this.nextButton.value = this.options.nextButtonText;
        L.DomEvent.on(this.nextButton, 'click', this._next, this);
        L.DomEvent.disableClickPropagation(this.nextButton);

        this.positionSliderLabel = L.DomUtil.create('label', 'leaflet-control-lightningstrikes-label leaflet-bar-part', this.controlContainer);
        this.positionSliderLabel.htmlFor = "lightningstrikes-positionslider";
        this.positionSliderLabel.textContent = this.options.positionSliderLabelText;

        this.positionSlider = L.DomUtil.create('input', 'leaflet-control-lightningstrikes-positionslider leaflet-bar-part', this.controlContainer);
        this.positionSlider.type = "range";
        this.positionSlider.id = "lightningstrikes-positionslider";
        this.positionSlider.min = 0;
        this.positionSlider.max = 0;
        this.positionSlider.value = 0;
        L.DomEvent.on(this.positionSlider, 'input', this._setPosition, this);
        L.DomEvent.disableClickPropagation(this.positionSlider);

        this.opacitySliderLabel = L.DomUtil.create('label', 'leaflet-control-lightningstrikes-label leaflet-bar-part', this.controlContainer);
        this.opacitySliderLabel.htmlFor = "lightningstrikes-opacityslider";
        this.opacitySliderLabel.textContent = this.options.opacitySliderLabelText;

        this.opacitySlider = L.DomUtil.create('input', 'leaflet-control-lightningstrikes-opacityslider leaflet-bar-part', this.controlContainer);
        this.opacitySlider.type = "range";
        this.opacitySlider.id = "lightningstrikes-opacityslider";
        this.opacitySlider.min = 0;
        this.opacitySlider.max = 100;
        this.opacitySlider.value = this.options.markerOpacity * 100;
        L.DomEvent.on(this.opacitySlider, 'input', this._setOpacity, this);
        L.DomEvent.disableClickPropagation(this.opacitySlider);

        this.closeButton = L.DomUtil.create('div', 'leaflet-control-lightningstrikes-close', this.container);
        L.DomEvent.on(this.closeButton, 'click', this.unload, this);

        var html = '<div id="lightningstrikes-timestamp" class="leaflet-control-lightningstrikes-timestamp"></div>';
        this.controlContainer.insertAdjacentHTML('beforeend', html);
    },

    _generateTimeSlots: function () {
        const now = new Date();
        const step = this.options.timeStepMinutes;
        const totalSlots = Math.ceil((this.options.maxHistoryHours * 60) / step);

        const minutes = now.getUTCMinutes();
        const remainder = minutes % step;
        now.setUTCMinutes(minutes - remainder);
        now.setUTCSeconds(0);
        now.setUTCMilliseconds(0);

        const slots = [];
        for (let i = totalSlots - 1; i >= 0; i--) {
            const slotStart = new Date(now.getTime() - i * step * 60000);
            const slotEnd = new Date(slotStart.getTime() + step * 60000);
            slots.push({ start: slotStart, end: slotEnd });
        }
        this.timeSlots = slots;
        this.positionSlider.max = slots.length - 1;
    },

    _fetchData: function () {
        return fetch(this.options.apiUrl)
            .then(response => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .then(geojson => {
                return geojson.features.map(f => ({
                    id: f.id,
                    lat: f.geometry.coordinates[1],
                    lng: f.geometry.coordinates[0],
                    time: new Date(f.properties.time),
                    amplitude: f.properties.amplitude,
                    icloud: f.properties.icloud
                }));
            });
    },

    _filterFeaturesBySlot: function (slotIndex) {
        const slot = this.timeSlots[slotIndex];
        if (!slot) return [];
        return this.allFeatures.filter(f => f.time >= slot.start && f.time < slot.end);
    },

    _formatUTCDateTime: function (date) {
        const year = date.getUTCFullYear();
        const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
        const day = date.getUTCDate().toString().padStart(2, '0');
        const hours = date.getUTCHours().toString().padStart(2, '0');
        const minutes = date.getUTCMinutes().toString().padStart(2, '0');
        const seconds = date.getUTCSeconds().toString().padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    },

    _displaySlot: function (slotIndex) {
        if (slotIndex === undefined || slotIndex < 0 || slotIndex >= this.timeSlots.length) {
            console.error('Invalid slotIndex:', slotIndex);
            return;
        }

        const slot = this.timeSlots[slotIndex];
        this.markerLayer.clearLayers();

        const features = this._filterFeaturesBySlot(slotIndex);
        const defaultIcon = new L.Icon.Default();

        features.forEach(f => {
            let icon;
            if (f.icloud) {
                icon = this.iconIntra || defaultIcon;
            } else {
                icon = this.iconSolo || defaultIcon;
            }

            const marker = L.marker([f.lat, f.lng], {
                icon: icon,
                opacity: this.options.markerOpacity
            });

            const formattedTime = this._formatUTCDateTime(f.time);
            const typeDesc = f.icloud ? "Cloud-to-cloud" : "Cloud-to-ground";

            const popupContent = `<b>UTC Time:</b> ${formattedTime}<br><b>Amplitude (kA):</b> ${f.amplitude}<br><b>Type:</b> ${typeDesc}`;

            const tooltipContent = `<div style='background:white; padding:1px 3px; border-radius:inherit;'><b>UTC Time:</b> ${formattedTime}<br><b>Type:</b> ${typeDesc}</div>`;

            marker.bindPopup(popupContent);
            marker.bindTooltip(tooltipContent);

            this.markerLayer.addLayer(marker);
        });

        if (!this._map.hasLayer(this.markerLayer)) {
            this.markerLayer.addTo(this._map);
        }

        this.currentSlotIndex = slotIndex;
        this.positionSlider.value = slotIndex;

        const startStr = this._formatUTCDate(slot.start);
        const endStr = this._formatUTCDate(slot.end);
        document.getElementById('lightningstrikes-timestamp').innerHTML = `${startStr}<br>${endStr}`;
    },

    _formatUTCDate: function (date) {
        const year = date.getUTCFullYear();
        const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
        const day = date.getUTCDate().toString().padStart(2, '0');
        const hour = date.getUTCHours().toString().padStart(2, '0');
        const minute = date.getUTCMinutes().toString().padStart(2, '0');
        return `${year}-${month}-${day} ${hour}:${minute}`;
    },

    _finalizeLoad: function () {
        this.positionSlider.max = this.timeSlots.length - 1;
        this._displaySlot(this.timeSlots.length - 1);
    },

    _setOpacity: function (e) {
        this.options.markerOpacity = e.target.value / 100;
        this.markerLayer.eachLayer(layer => {
            layer.setOpacity(this.options.markerOpacity);
        });
    },

    _setPosition: function (e) {
        this._stop();
        this._displaySlot(parseInt(e.target.value));
    },

    _stop: function () {
        if (this.animationTimer) {
            clearTimeout(this.animationTimer);
            this.animationTimer = false;
            return true;
        }
        return false;
    },

    _play: function () {
        let nextIndex = this.currentSlotIndex + 1;
        if (nextIndex >= this.timeSlots.length) {
            nextIndex = 0;
        }
        this._displaySlot(nextIndex);
        this.animationTimer = setTimeout(() => this._play(), this.options.animationInterval);
    },

    _playStop: function () {
        if (!this._stop()) {
            this._play();
        }
    },

    _prev: function (e) {
        L.DomEvent.stopPropagation(e);
        L.DomEvent.preventDefault(e);
        this._stop();
        let prevIndex = this.currentSlotIndex - 1;
        if (prevIndex < 0) prevIndex = this.timeSlots.length - 1;
        this._displaySlot(prevIndex);
    },

    _next: function (e) {
        L.DomEvent.stopPropagation(e);
        L.DomEvent.preventDefault(e);
        this._stop();
        let nextIndex = this.currentSlotIndex + 1;
        if (nextIndex >= this.timeSlots.length) nextIndex = 0;
        this._displaySlot(nextIndex);
    },

    unload: function () {
        this._stop();
        // Remove attribution from map
        this._map.attributionControl.removeAttribution(this.options.attribution);
        L.DomUtil.remove(this.controlContainer);
        L.DomUtil.remove(this.closeButton);
        L.DomUtil.removeClass(this.container, 'leaflet-control-lightningstrikes-active');
        this.active = false;

        if (this._map.hasLayer(this.markerLayer)) {
            this._map.removeLayer(this.markerLayer);
        }
        this.markerLayer.clearLayers();
        this.allFeatures = [];
    }
});

L.control.lightningStrikes = function (opts) {
    return new L.Control.LightningStrikes(opts);
};
