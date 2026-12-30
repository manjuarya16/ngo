const fs = require('fs');
const content = fs.readFileSync('d:\\ngo-management\\client\\src\\pages\\apps\\StockReports\\index.tsx', 'utf8');

// just compile using babel to see where exactly it fails
try {
  require('@babel/core').transformSync(content, {
    presets: ['@babel/preset-react', '@babel/preset-typescript']
  });
  console.log("No syntax error found by babel");
} catch(e) {
  console.error("Syntax Error: ", e.message);
}
