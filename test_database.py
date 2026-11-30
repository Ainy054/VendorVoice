import os
import tempfile
import unittest
from database import init_db, add_transaction, get_summary, get_stock

class DatabaseTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = os.path.join(self.tmp.name, "test.db")
        init_db(self.db)
    def tearDown(self):
        self.tmp.cleanup()
    def add(self, kind, qty, amount):
        return add_transaction(self.db, {"kind":kind,"item":"tomatoes","quantity":qty,"unit":"kg","amount":amount})
    def test_summary_and_stock(self):
        self.add("purchase",20,400)
        self.add("sale",12,360)
        self.add("expense",1,50)
        s=get_summary(self.db, __import__("datetime").date.today().isoformat())
        self.assertEqual(s["sales"],360)
        self.assertEqual(s["estimated_net"],-90)
        self.assertEqual(get_stock(self.db)[0]["available"],8)
    def test_invalid_kind_rejected(self):
        with self.assertRaises(ValueError):
            self.add("refund",1,10)

if __name__ == "__main__":
    unittest.main()
