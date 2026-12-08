// Krishi AI - Smart Crop Doctor
// Minimal JavaScript for button interactions and UI management

// DOM Elements
const scanBtn = document.getElementById('scanBtn');
const uploadBtn = document.getElementById('uploadBtn');
const fileInput = document.getElementById('fileInput');
const resetBtn = document.getElementById('resetBtn');
const resultSection = document.getElementById('resultSection');
const diseaseName = document.getElementById('diseaseName');
const healthIndicator = document.getElementById('healthIndicator');
const confidenceBar = document.getElementById('confidenceBar');
const confidenceText = document.getElementById('confidenceText');
const treatmentAdvice = document.getElementById('treatmentAdvice');
const causeText = document.getElementById('causeText');
const temperature = document.getElementById('temperature');
const weatherCondition = document.getElementById('weatherCondition');

// Event Listeners
scanBtn.addEventListener('click', handleScanClick);
uploadBtn.addEventListener('click', handleUploadClick);
fileInput.addEventListener('change', handleFileChange);
resetBtn.addEventListener('click', resetToScan);

// Handle Scan Button Click
function handleScanClick() {
    console.log('[v0] Scan button clicked - ready for AI script integration');
    // This will be connected to the existing JavaScript AI script
    // The AI script will call displayResults() with the analyzed data
    alert('📷 Camera scan ready!\n\nConnect your AI script here to process the image.');
}

// Handle Upload Button Click
function handleUploadClick() {
    fileInput.click();
}

// Handle File Upload
function handleFileChange(event) {
    const file = event.target.files[0];
    if (file) {
        console.log('[v0] File selected:', file.name);
        // Create a preview
        const reader = new FileReader();
        reader.onload = function(e) {
            console.log('[v0] File loaded, ready for AI analysis');
            // Pass the image data to the existing AI script
            // Example: window.analyzeImage(e.target.result);
            
            // For demo purposes, show mock results
            displayResults({
                disease: 'Leaf Rust',
                confidence: 85,
                healthy: false,
                treatment: [
                    'Remove infected leaves',
                    'Apply fungicide spray',
                    'Improve air circulation'
                ],
                cause: 'High humidity and wet weather conditions create ideal environment for fungal growth.',
                temperature: '28°C',
                weather: 'Humid'
            });
        };
        reader.readAsDataURL(file);
    }
}

// Display Results from AI Analysis
function displayResults(data) {
    console.log('[v0] Displaying results:', data);
    
    // Update Disease Name
    diseaseName.textContent = data.disease || 'Unknown Disease';
    
    // Update Health Indicator
    const isHealthy = data.healthy !== false;
    if (!isHealthy) {
        healthIndicator.classList.add('unhealthy');
        healthIndicator.querySelector('.indicator-text').textContent = 'Plant Status: Diseased';
    } else {
        healthIndicator.classList.remove('unhealthy');
        healthIndicator.querySelector('.indicator-text').textContent = 'Plant Status: Healthy';
    }
    
    // Update Confidence Level
    const confidence = data.confidence || 0;
    confidenceBar.style.width = confidence + '%';
    confidenceText.textContent = confidence + '%';
    
    // Update Treatment Advice
    if (data.treatment && Array.isArray(data.treatment)) {
        treatmentAdvice.innerHTML = data.treatment
            .map(advice => `<li>${advice}</li>`)
            .join('');
    }
    
    // Update Cause of Disease
    causeText.textContent = data.cause || 'Cause information not available';
    
    // Update Weather Info
    temperature.textContent = data.temperature || '--°C';
    weatherCondition.textContent = data.weather || '--';
    
    // Show Result Section
    resultSection.classList.remove('hidden');
    
    // Scroll to results
    setTimeout(() => {
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
}

// Reset to Scan View
function resetToScan() {
    console.log('[v0] Resetting to scan view');
    resultSection.classList.add('hidden');
    fileInput.value = '';
    
    // Scroll back to top
    document.querySelector('.scan-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Initialize
console.log('[v0] Krishi AI - Smart Crop Doctor initialized');
console.log('[v0] Ready to connect with AI analysis script');

// Hook for external AI script
// Usage: window.krishi.analyze(imageData) or window.displayResults(data)
window.krishi = {
    displayResults: displayResults,
    reset: resetToScan
};
