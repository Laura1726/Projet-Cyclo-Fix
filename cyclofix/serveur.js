const config = require('./config');
config.verifierConfig();

const app = require('./app');

app.listen(config.PORT, () => {
  console.log(`Cyclo'Fix         http://localhost:${config.PORT}`);
  console.log(`Documentation     http://localhost:${config.PORT}/api-docs`);
});
