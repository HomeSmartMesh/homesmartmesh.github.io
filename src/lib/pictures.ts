import {focusPosition} from '../../tools/photos/page/focus.js';
import {pictureName} from '../../tools/photos/page/picture-name.js';
import {site} from '../site';
import type {Photo} from './db';

export const pictureUrl = (photo: Photo, width: number) => `${site.photos}/${photo.id.split('/')[0]}/${pictureName(photo, width)}`;
export const largest = (photo: Photo) => pictureUrl(photo, Math.max(...photo.widths));
export const srcset = (photo: Photo) => photo.widths.map((width) => `${pictureUrl(photo, width)} ${width}w`).join(', ');
/** Where a crop of this shape (width divided by height) has to sit to keep the author's focus point in view. */
/** For tiles that change their shape: keeps the focus point in view when the sides are cut as well as when top and bottom are. */
export const anyPosition = (photo: Photo) => `${position(photo, 0.9).split(' ')[0]} ${position(photo, 2.4).split(' ')[1]}`;
export const position = (photo: Photo, ratio: number): string => focusPosition(photo.focus, photo.width / photo.height, ratio);
