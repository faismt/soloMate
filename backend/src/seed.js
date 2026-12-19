import {config} from './config.js';
import {openStore} from './store.js';
import {seedDemo} from './seed-data.js';
if(!config.demo)throw Error('Demo seed disabled');
const db=await openStore(config);await seedDemo(db);await db.close();console.log('Sample data ready.');
