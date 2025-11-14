const CryptoJS = require('crypto-js');

class EncryptionManager {
  encryptData(data, password) {
    return CryptoJS.AES.encrypt(JSON.stringify(data), password).toString();
  }

  decryptData(encryptedData, password) {
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedData, password);
      const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
      return JSON.parse(decryptedString);
    } catch (error) {
      throw new Error('Invalid password or corrupted data');
    }
  }

  hashPassword(password) {
    return CryptoJS.SHA256(password).toString();
  }

  verifyPassword(password, hash) {
    return this.hashPassword(password) === hash;
  }
}

module.exports = new EncryptionManager();
