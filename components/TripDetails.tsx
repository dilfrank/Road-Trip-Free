import { EvidenceStory } from './EvidenceStory';
import type { Alternative } from '../lib/alternatives';
export function TripDetails({option,original}:{option:Alternative;original:string;limitations:string[]}){return <EvidenceStory key={option.id+original} option={option} original={original}/>;}
