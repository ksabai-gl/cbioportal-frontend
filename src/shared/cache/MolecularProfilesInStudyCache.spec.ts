import { assert } from 'chai';
import MolecularProfilesInStudyCache from './MolecularProfilesInStudyCache';
import { MolecularProfile } from 'cbioportal-ts-api-client';

describe('MolecularProfilesInStudyCache', () => {
    describe('bug fix: addData() without explicit metadata', () => {
        it('keys data by the profile-derived studyId, not "undefined"', () => {
            const cache = new MolecularProfilesInStudyCache();
            const studyId = 'study_x';
            const profiles = [
                { molecularProfileId: 'study_x_mutations', studyId } as MolecularProfile,
                { molecularProfileId: 'study_x_cna', studyId } as MolecularProfile,
            ];

            // Simulates a store seeding the cache directly with already-fetched
            // profiles, bypassing fetch() and its explicit studyId metadata arg.
            cache.addData([profiles]);

            const cached = cache.peek(studyId);
            assert.isNotNull(
                cached,
                'profiles should be retrievable by studyId after addData()'
            );
            assert.equal(cached!.status, 'complete');
            assert.deepEqual(cached!.data, profiles);
        });

        it('never stores an entry under the literal key "undefined"', () => {
            const cache = new MolecularProfilesInStudyCache();
            const studyId = 'study_y';
            const profiles = [
                { molecularProfileId: 'study_y_mutations', studyId } as MolecularProfile,
            ];

            cache.addData([profiles]);

            // @ts-ignore - internal cache map used for verification only
            const rawCache = (cache as any).cache;
            assert.isUndefined(
                rawCache['undefined'],
                'no cache entry should ever be stored under the literal key "undefined"'
            );
        });
    });

    describe('regression: fetch()-based path (explicit studyId metadata)', () => {
        it('still keys data by the explicitly supplied studyId', async () => {
            const cache = new MolecularProfilesInStudyCache();
            const studyId = 'study_z';
            const profiles = [
                { molecularProfileId: 'study_z_mutations', studyId } as MolecularProfile,
            ];

            // Simulate the internal cache population that fetch() performs,
            // i.e. dataToKey invoked WITH the studyId metadata argument.
            (cache as any).addData([profiles], studyId);

            const cached = cache.peek(studyId);
            assert.isNotNull(cached);
            assert.deepEqual(cached!.data, profiles);
        });
    });

    describe('impact: multiple studies populated via addData() without metadata', () => {
        it('does not cross-contaminate cache keys across studies', () => {
            const cache = new MolecularProfilesInStudyCache();
            const profilesA = [
                { molecularProfileId: 'a1', studyId: 'study_a' } as MolecularProfile,
            ];
            const profilesB = [
                { molecularProfileId: 'b1', studyId: 'study_b' } as MolecularProfile,
            ];

            cache.addData([profilesA]);
            cache.addData([profilesB]);

            assert.deepEqual(cache.peek('study_a')!.data, profilesA);
            assert.deepEqual(cache.peek('study_b')!.data, profilesB);
        });
    });

    describe('edge cases', () => {
        it('handles an empty profiles array with no studyId fallback available', () => {
            const cache = new MolecularProfilesInStudyCache();
            const emptyProfiles: MolecularProfile[] = [];

            // No studyId can be derived (array empty, no metadata) - dataToKey
            // falls back to the (undefined) studyId argument, matching prior
            // behavior for this unrecoverable case; must not throw.
            assert.doesNotThrow(() => cache.addData([emptyProfiles]));
        });

        it('peek() returns null for a studyId that was never added', () => {
            const cache = new MolecularProfilesInStudyCache();
            assert.isNull(cache.peek('never_added_study'));
        });
    });
});
