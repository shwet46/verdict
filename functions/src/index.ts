import { initializeApp } from 'firebase-admin/app';

initializeApp();

export { embedText } from './embedText';
export { semanticSearch } from './semanticSearch';
export { redditSearch } from './redditSearch';
export { deleteUserData } from './deleteUserData';
export { aggregateTrending, aggregateTrendingScheduler } from './aggregateTrending';
export { recheckWatchlist, recheckWatchlistScheduler } from './recheckWatchlist';
