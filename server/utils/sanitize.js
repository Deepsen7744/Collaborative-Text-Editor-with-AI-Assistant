// Basic input sanitization to prevent XSS attacks
const sanitizeInput = (input) => {
  if (typeof input !== 'string') {
    return input;
  }
  // Remove HTML tags and escape special characters
  return input
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/[<>]/g, '') // Remove remaining angle brackets
    .trim();
};

const sanitizeHTML = (html) => {
  if (typeof html !== 'string') {
    return html;
  }
  // Allow safe HTML tags for rich text editor
  // This is a basic sanitization - in production, use a proper library
  const allowedTags = ['p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'a', 'div', 'span'];
  const tagPattern = new RegExp(`<(?!\/?(${allowedTags.join('|')})\\s*\/?>)[^>]+>`, 'gi');
  
  return html
    .replace(tagPattern, '') // Remove disallowed tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, ''); // Remove event handlers
};

module.exports = {
  sanitizeInput,
  sanitizeHTML,
};

