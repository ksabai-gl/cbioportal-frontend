import LazyMobXCache, { AugmentedData } from '../lib/LazyMobXCache';
import {
    MolecularProfile,
    MolecularProfileFilter,
} from 'cbioportal-ts-api-client';
import client from '../api/cbioportalClientInstance';
import _ from 'lodash';

function queryToKey(studyId: string) {
    return studyId;
}

function dataToKey(molecularProfiles: MolecularProfile[], studyId: string) {
    return studyId;
}

async function fetch(
    studyIds: string[]
): Promise<AugmentedData<MolecularProfile[], string>[]> {
    try {
        let profiles: MolecularProfile[] = await client.fetchMolecularProfilesUsingPOST(
            {
                molecularProfileFilter: {
                    studyIds,
                } as MolecularProfileFilter,
            }
        );

        const profilesByStudy = _.groupBy(profiles, profile => profile.studyId);
        return studyIds.map(studyId => {
            const data = [profilesByStudy[studyId] || []];
            return {
                data,
                meta: studyId,
            };
        });
    } catch (err) {
        // Always surface a real Error with context so LazyMobXCache.markError /
        // tryTrigger produce a diagnosable failure instead of an opaque/undefined one.
        throw new Error(
            `MolecularProfilesInStudyCache: failed to fetch molecular profiles for studies [${studyIds.join(
                ', '
            )}]: ${err instanceof Error ? err.message : String(err)}`
        );
    }
}

export default class MolecularProfilesInStudyCache extends LazyMobXCache<
    MolecularProfile[],
    string,
    string
> {
    constructor() {
        super(queryToKey, dataToKey, fetch);
    }
}
