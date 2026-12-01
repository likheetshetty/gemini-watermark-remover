/**
 * SynthID Bypass Module
 * 
 * Implements multiple techniques to disrupt invisible AI watermarks (like SynthID)
 * embedded in images. Uses browser-viable, lightweight methods.
 * 
 * Techniques:
 * 1. JPEG Recompression - Cycles through JPEG codec to disrupt DCT-embedded patterns
 * 2. Gaussian Noise + Denoise - "Launders" pixels by adding noise then smoothing
 * 3. Color Channel Perturbation - Subtle RGB shifts to break spread-spectrum watermarks
 * 4. Frequency Filtering - Attenuates mid-high frequencies where watermarks hide
 */

// ============================================================================
// MAIN ENTRY POINT
// ============================================================================

/**
 * Apply multi-layer SynthID disruption to an image canvas.
 * Chains multiple techniques for maximum watermark disruption.
 * 
 * @param {HTMLCanvasElement} canvas - Source canvas to process
 * @param {Object} options - Configuration options
 * @param {number} options.jpegQuality - JPEG quality (0-1), default 0.82
 * @param {number} options.jpegCycles - Number of JPEG recompress cycles, default 3
 * @param {number} options.noiseSigma - Gaussian noise strength, default 2.5
 * @param {number} options.colorPerturbation - RGB shift magnitude, default 2
 * @returns {Promise<HTMLCanvasElement>} Processed canvas
 */
async function applySynthIDBypass(canvas, options = {}) {
    const {
        jpegQuality = 0.82,
        jpegCycles = 3,
        noiseSigma = 2.5,
        colorPerturbation = 2
    } = options;

    console.log('[SynthID-Bypass] Starting multi-layer watermark disruption...');
    const startTime = performance.now();

    let processedCanvas = canvas;

    // Step 1: JPEG Recompression (most effective for DCT-embedded watermarks)
    console.log('[SynthID-Bypass] Step 1: JPEG recompression cycling...');
    processedCanvas = await jpegRecompress(processedCanvas, jpegQuality, jpegCycles);

    // Step 2: Gaussian Noise + Denoise (simulates diffusion "laundering")
    console.log('[SynthID-Bypass] Step 2: Noise injection and denoising...');
    processedCanvas = applyNoiseAndDenoise(processedCanvas, noiseSigma);

    // Step 3: Color Channel Perturbation (disrupts spread-spectrum watermarks)
    console.log('[SynthID-Bypass] Step 3: Color channel perturbation...');
    processedCanvas = perturbColorChannels(processedCanvas, colorPerturbation);

    // Step 4: Final JPEG pass to consolidate changes
    console.log('[SynthID-Bypass] Step 4: Final consolidation pass...');
    processedCanvas = await jpegRecompress(processedCanvas, 0.92, 1);

    const elapsed = (performance.now() - startTime).toFixed(0);
    console.log(`[SynthID-Bypass] Complete! Processed in ${elapsed}ms`);

    return processedCanvas;
}

// ============================================================================
// TECHNIQUE 1: JPEG RECOMPRESSION
// ============================================================================

/**
 * Cycle image through JPEG encoding/decoding.
 * JPEG's DCT quantization disrupts frequency-embedded watermarks.
 * 
 * @param {HTMLCanvasElement} canvas - Source canvas
 * @param {number} quality - JPEG quality (0-1)
 * @param {number} cycles - Number of encode/decode cycles
 * @returns {Promise<HTMLCanvasElement>} Processed canvas
 */
async function jpegRecompress(canvas, quality = 0.82, cycles = 3) {
    let currentCanvas = canvas;

    for (let i = 0; i < cycles; i++) {
        // Encode to JPEG
        const dataUrl = currentCanvas.toDataURL('image/jpeg', quality);

        // Decode back to canvas
        currentCanvas = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const newCanvas = document.createElement('canvas');
                newCanvas.width = img.width;
                newCanvas.height = img.height;
                const ctx = newCanvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0);
                resolve(newCanvas);
            };
            img.onerror = reject;
            img.src = dataUrl;
        });
    }

    return currentCanvas;
}

// ============================================================================
// TECHNIQUE 2: GAUSSIAN NOISE + DENOISE
// ============================================================================

/**
 * Add Gaussian noise then apply smoothing filter.
 * This "launders" pixel values, disrupting embedded patterns.
 * Similar principle to diffusion-based bypass but much lighter.
 * 
 * @param {HTMLCanvasElement} canvas - Source canvas
 * @param {number} sigma - Noise standard deviation (2-4 recommended)
 * @returns {HTMLCanvasElement} Processed canvas
 */
function applyNoiseAndDenoise(canvas, sigma = 2.5) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Step 1: Add Gaussian noise
    for (let i = 0; i < data.length; i += 4) {
        const noise = gaussianRandom() * sigma;
        data[i] = clamp(data[i] + noise, 0, 255);     // R
        data[i + 1] = clamp(data[i + 1] + noise, 0, 255); // G
        data[i + 2] = clamp(data[i + 2] + noise, 0, 255); // B
        // Alpha unchanged
    }

    ctx.putImageData(imageData, 0, 0);

    // Step 2: Apply 3x3 box blur to "denoise"
    const blurredData = boxBlur3x3(ctx.getImageData(0, 0, canvas.width, canvas.height));
    ctx.putImageData(blurredData, 0, 0);

    return canvas;
}

/**
 * Generate a random number with Gaussian distribution (mean=0, std=1)
 * Uses Box-Muller transform
 */
function gaussianRandom() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Clamp value to range
 */
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

/**
 * Apply 3x3 box blur (fast approximation of Gaussian blur)
 */
function boxBlur3x3(imageData) {
    const width = imageData.width;
    const height = imageData.height;
    const src = imageData.data;
    const dst = new Uint8ClampedArray(src.length);

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let rSum = 0, gSum = 0, bSum = 0, count = 0;

            // Sample 3x3 neighborhood
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const nx = Math.max(0, Math.min(width - 1, x + dx));
                    const ny = Math.max(0, Math.min(height - 1, y + dy));
                    const idx = (ny * width + nx) * 4;
                    rSum += src[idx];
                    gSum += src[idx + 1];
                    bSum += src[idx + 2];
                    count++;
                }
            }

            const dstIdx = (y * width + x) * 4;
            dst[dstIdx] = Math.round(rSum / count);
            dst[dstIdx + 1] = Math.round(gSum / count);
            dst[dstIdx + 2] = Math.round(bSum / count);
            dst[dstIdx + 3] = src[dstIdx + 3]; // Preserve alpha
        }
    }

    return new ImageData(dst, width, height);
}

// ============================================================================
// TECHNIQUE 3: COLOR CHANNEL PERTURBATION
// ============================================================================

/**
 * Apply subtle random shifts to RGB channels.
 * Spread-spectrum watermarks rely on precise color values.
 * 
 * @param {HTMLCanvasElement} canvas - Source canvas
 * @param {number} magnitude - Max shift per channel (1-3 recommended)
 * @returns {HTMLCanvasElement} Processed canvas
 */
function perturbColorChannels(canvas, magnitude = 2) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Use a deterministic but varying pattern for perturbation
    // This is more effective than pure random as it creates structured disruption
    for (let i = 0; i < data.length; i += 4) {
        const pixelIndex = i / 4;

        // Create pseudo-random but deterministic perturbation per channel
        const rShift = ((pixelIndex * 7) % (magnitude * 2 + 1)) - magnitude;
        const gShift = ((pixelIndex * 13) % (magnitude * 2 + 1)) - magnitude;
        const bShift = ((pixelIndex * 23) % (magnitude * 2 + 1)) - magnitude;

        data[i] = clamp(data[i] + rShift, 0, 255);
        data[i + 1] = clamp(data[i + 1] + gShift, 0, 255);
        data[i + 2] = clamp(data[i + 2] + bShift, 0, 255);
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

// ============================================================================
// TECHNIQUE 4: FREQUENCY DOMAIN FILTERING (Simplified DCT approach)
// ============================================================================

/**
 * Apply high-frequency attenuation using a sharpness reduction filter.
 * This is a simplified approach that doesn't require full DCT implementation.
 * Watermarks often hide in mid-high frequencies.
 * 
 * @param {HTMLCanvasElement} canvas - Source canvas  
 * @param {number} strength - Filter strength (0-1)
 * @returns {HTMLCanvasElement} Processed canvas
 */
function attenuateHighFrequencies(canvas, strength = 0.3) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Apply weighted blur that targets high frequencies
    const blurred = boxBlur3x3(imageData);
    const src = imageData.data;
    const blur = blurred.data;

    // Blend original with blurred based on strength
    // This effectively attenuates high-frequency components
    for (let i = 0; i < src.length; i += 4) {
        src[i] = Math.round(src[i] * (1 - strength) + blur[i] * strength);
        src[i + 1] = Math.round(src[i + 1] * (1 - strength) + blur[i + 1] * strength);
        src[i + 2] = Math.round(src[i + 2] * (1 - strength) + blur[i + 2] * strength);
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

// Export for use in content.js and worker
if (typeof window !== 'undefined') {
    window.SynthIDBypass = {
        apply: applySynthIDBypass,
        jpegRecompress,
        applyNoiseAndDenoise,
        perturbColorChannels,
        attenuateHighFrequencies
    };
}

// For worker context
if (typeof self !== 'undefined' && typeof window === 'undefined') {
    self.SynthIDBypass = {
        apply: applySynthIDBypass,
        jpegRecompress,
        applyNoiseAndDenoise,
        perturbColorChannels,
        attenuateHighFrequencies
    };
}
