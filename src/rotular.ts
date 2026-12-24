import * as Analise from './analise';
import * as Avaliacao from './avaliacao';
import { carregarDetector } from './escala';

Object.assign(globalThis, { Analise, Avaliacao, carregarDetector });
