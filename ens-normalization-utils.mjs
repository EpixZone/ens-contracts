import { ens_normalize } from '@adraffy/ens-normalize';

/**
 * ENS Normalization Utilities
 * Implements ENSIP-15 compatible validation and normalization
 */

/**
 * Normalize a domain name according to ENS standards
 * @param {string} name - The domain name to normalize
 * @returns {string} - The normalized domain name
 * @throws {Error} - If the name contains invalid characters
 */
export function normalizeENSName(name) {
  try {
    return ens_normalize(name);
  } catch (error) {
    throw new Error(`Invalid domain name: ${error.message}`);
  }
}

/**
 * Check if a domain name is valid according to ENS standards
 * @param {string} name - The domain name to validate
 * @returns {boolean} - True if valid, false otherwise
 */
export function isValidENSName(name) {
  try {
    ens_normalize(name);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get detailed validation information for a domain name
 * @param {string} name - The domain name to analyze
 * @returns {object} - Validation details
 */
export function validateENSName(name) {
  const result = {
    original: name,
    normalized: null,
    isValid: false,
    errors: [],
    warnings: [],
    features: {
      hasEmoji: false,
      hasNonASCII: false,
      hasConfusables: false,
      scriptMixing: false,
      length: name.length
    }
  };

  try {
    // Attempt normalization
    result.normalized = ens_normalize(name);
    result.isValid = true;
    
    // Analyze features
    result.features.hasEmoji = /\p{Emoji}/u.test(name);
    result.features.hasNonASCII = /[^\x00-\x7F]/.test(name);
    result.features.length = [...name].length; // Unicode-aware length
    
    // Check for potential confusables (simplified check)
    const confusablePatterns = [
      /[а-я]/u, // Cyrillic that looks like Latin
      /[αβγδεζηθικλμνξοπρστυφχψω]/u, // Greek that looks like Latin
      /[０-９]/u, // Full-width digits
      /[Ａ-Ｚａ-ｚ]/u, // Full-width Latin
    ];
    
    result.features.hasConfusables = confusablePatterns.some(pattern => pattern.test(name));
    
    // Check for script mixing (simplified)
    const scripts = {
      latin: /[a-zA-Z]/,
      cyrillic: /[а-яё]/ui,
      greek: /[α-ωΑ-Ω]/u,
      arabic: /[\u0600-\u06FF]/u,
      chinese: /[\u4e00-\u9fff]/u,
      japanese: /[\u3040-\u309f\u30a0-\u30ff]/u,
      korean: /[\uac00-\ud7af]/u,
    };
    
    const foundScripts = Object.keys(scripts).filter(script => scripts[script].test(name));
    result.features.scriptMixing = foundScripts.length > 1;
    
    // Generate warnings
    if (result.features.hasConfusables) {
      result.warnings.push('Contains characters that may be confusable with others');
    }
    
    if (result.features.scriptMixing) {
      result.warnings.push('Mixes multiple scripts (e.g., Latin + Cyrillic)');
    }
    
    if (result.features.hasEmoji) {
      result.warnings.push('Contains emoji characters');
    }
    
    if (result.original !== result.normalized) {
      result.warnings.push('Name was normalized (characters were changed)');
    }
    
  } catch (error) {
    result.isValid = false;
    result.errors.push(error.message);
  }
  
  return result;
}

/**
 * Test various domain names and show validation results
 */
export function testENSValidation() {
  const testCases = [
    // Valid cases
    'hello',
    'café',
    '测试',
    '😀',
    'hello-world',
    'a',
    
    // Potentially problematic cases
    'hеllo', // Contains Cyrillic 'е' instead of Latin 'e'
    'раypal', // Cyrillic + Latin mixing
    'gооgle', // Contains Cyrillic 'о' instead of Latin 'o'
    'аpple', // Cyrillic 'а' instead of Latin 'a'
    'hello world', // Space
    'hello.world', // Dot
    'hello\u200d', // Zero-width joiner
    'hello\u200c', // Zero-width non-joiner
    
    // Emoji sequences
    '👨‍👩‍👧‍👦', // Family emoji
    '🏴󠁧󠁢󠁥󠁮󠁧󠁿', // Flag emoji
    '👨🏻‍💻', // Skin tone modifier
    
    // Edge cases
    '',
    '-hello',
    'hello-',
    '--',
  ];
  
  console.log('🧪 ENS Validation Test Results:');
  console.log('═'.repeat(80));
  
  testCases.forEach(testCase => {
    const result = validateENSName(testCase);
    const displayName = testCase || '<empty>';
    
    console.log(`\n📝 Testing: "${displayName}"`);
    console.log(`   Valid: ${result.isValid ? '✅' : '❌'}`);
    
    if (result.normalized && result.normalized !== result.original) {
      console.log(`   Normalized: "${result.normalized}"`);
    }
    
    if (result.errors.length > 0) {
      console.log(`   Errors: ${result.errors.join(', ')}`);
    }
    
    if (result.warnings.length > 0) {
      console.log(`   Warnings: ${result.warnings.join(', ')}`);
    }
    
    const features = [];
    if (result.features.hasEmoji) features.push('emoji');
    if (result.features.hasNonASCII) features.push('non-ASCII');
    if (result.features.hasConfusables) features.push('confusables');
    if (result.features.scriptMixing) features.push('script-mixing');
    
    if (features.length > 0) {
      console.log(`   Features: ${features.join(', ')}`);
    }
  });
  
  console.log('\n═'.repeat(80));
  console.log('✅ ENS validation test complete!');
}

/**
 * Create a validation function for use in web interfaces
 * @returns {function} - Validation function
 */
export function createDomainValidator() {
  return function validateDomain(domain) {
    if (!domain || domain.trim() === '') {
      return { valid: false, error: 'Domain cannot be empty' };
    }
    
    const validation = validateENSName(domain.trim());
    
    if (!validation.isValid) {
      return { 
        valid: false, 
        error: `Invalid domain: ${validation.errors.join(', ')}` 
      };
    }
    
    const warnings = validation.warnings;
    
    return {
      valid: true,
      normalized: validation.normalized,
      warnings: warnings.length > 0 ? warnings : null,
      features: validation.features
    };
  };
}

// Example usage and testing
if (import.meta.url === `file://${process.argv[1]}`) {
  testENSValidation();
}
