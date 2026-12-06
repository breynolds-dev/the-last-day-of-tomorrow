import unittest
import srd

class SRDTests(unittest.TestCase):
    def test_git_blob_hash(self):
        self.assertEqual(srd.blob_sha(b""), "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391")
    def test_all_indexes(self):
        for kind in srd.DATASETS:
            self.assertEqual(len(srd.index(kind)), srd.DATASETS[kind]["count"])
    def test_tarrasque(self):
        row, = srd.lookup("monsters", "tarrasque")
        self.assertEqual((row["ac"], row["hp"], row["cr"], row["xp"]), ([25], 697, 30, 155000))
    def test_archmage(self):
        row, = srd.lookup("monsters", "Archmage")
        self.assertEqual((row["ac"], row["hp"], row["cr"], row["xp"]), ([17], 170, 12, 8000))
    def test_counterspell(self):
        row, = srd.lookup("spells", "counterspell")
        self.assertEqual(row["level"], 3)
    def test_missing(self):
        with self.assertRaises(ValueError):
            srd.lookup("monsters", "not-a-creature-1234")
if __name__ == "__main__":
    unittest.main()
