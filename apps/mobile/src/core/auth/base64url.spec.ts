import { base64ToBase64Url, base64UrlToBase64 } from './base64url';

describe('base64url', () => {
  it('adds padding and swaps the url-safe characters', () => {
    expect(base64UrlToBase64('QZXtnsuY_GNcbgzM5TYwIXTmvvcQtjY0cyZu6wk8n4w')).toBe(
      'QZXtnsuY/GNcbgzM5TYwIXTmvvcQtjY0cyZu6wk8n4w=',
    );
    expect(base64UrlToBase64('ab-_')).toBe('ab+/');
    expect(base64UrlToBase64('YQ')).toBe('YQ==');
  });

  it('strips padding and swaps back', () => {
    expect(base64ToBase64Url('ab+/YQ==')).toBe('ab-_YQ');
  });

  it('round-trips', () => {
    const value = 'dGVzdC12YWx1ZV8_';
    expect(base64ToBase64Url(base64UrlToBase64(value))).toBe(value);
  });
});
