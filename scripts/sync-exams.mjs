import { fileURLToPath } from 'node:url';
import { loadLocalModule } from './project-module.mjs';

const { syncExams } = loadLocalModule('examFiles');
const directory = fileURLToPath(new URL('../public/data/exams/', import.meta.url));
const catalog = syncExams(directory);
console.log('Đã kiểm tra và đồng bộ', catalog.length, 'bộ đề.');
