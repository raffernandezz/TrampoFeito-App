// Dados de estados e cidades do Brasil
// Importado de estados-cidades.json

export type Estado = {
  sigla: string;
  nome: string;
  cidades: string[];
};

export type EstadosCidadesData = {
  estados: Estado[];
};

// Importar os dados do JSON usando require (compatível com React Native)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const estadosCidadesData: EstadosCidadesData = require('../../estados-cidades.json');

export default estadosCidadesData;
