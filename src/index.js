import { registerBlockType } from '@wordpress/blocks';
import './editor.scss';
import metadata from './block.json';
import Edit from './Components/Backend/Edit';


registerBlockType(metadata.name, {
  ...metadata,
  icon: 'chart-line',
  edit: Edit,
  save: () => null,
});
