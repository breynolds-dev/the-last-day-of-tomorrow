# 2024 SRD integration
Canonical rules: SRD 5.2.1 (official document: https://www.dndbeyond.com/srd). Data provider: [5e-bits/5e-srd-api](https://github.com/5e-bits/5e-srd-api), pinned in [manifest.json](manifest.json). Use the compact factual indexes in Git for routine queries; raw source files are downloaded locally and ignored by Git pending upstream license/coverage reconciliation. Do not use a 2014 fallback. The data provider's 2024 label is not proof of complete 5.2.1 parity.
## Lookup without network (Python 3, standard library)
From repository root:
```sh
python3 srd/scripts/srd.py lookup monsters tarrasque
python3 srd/scripts/srd.py lookup spells counterspell
python3 srd/scripts/srd.py validate
python3 -m unittest discover -s srd/scripts -p 'test_*.py'
```
## Full local cache (network required once)
```sh
python3 srd/scripts/srd.py sync all
python3 srd/scripts/srd.py validate --full
python3 srd/scripts/srd.py lookup monsters tarrasque --full
```
The sync command fetches immutable upstream paths and checks Git blob SHA before writing. No API key or external package required. If download fails, keep using committed indexes or retrieve the pinned file through GitHub and select just the needed record. Full cache is not claimed to be present in this repository. No silent fallback. Do not commit downloaded prose until licensing and inclusion checks are resolved.
## Agent convention
Use stable reference `srd:2024:monsters:tarrasque` (kind and id). Read manifest, look up relevant entry only, then read exact official rule/record for actions or traits. Store homebrew separately as overrides; never mutate source. A factual index does not certify rules prose. See [validation](validation.md) and [attribution](../licenses/README.md).
