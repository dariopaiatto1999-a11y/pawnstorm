/* Opening book: named lines (ECO code | name | SAN moves). Used for "Book" moves, opening names and bot openings. */
var PSOpenings = (function () {
  'use strict';
  var DATA = [
    'A00|Polish Opening|b4', 'A00|Grob Opening|g4', "A00|Van't Kruijs Opening|e3", 'A00|Mieses Opening|d3',
    'A00|Saragossa Opening|c3', 'A00|Clemenz Opening|h3', 'A00|Ware Opening|a4', 'A00|Durkin Opening|Na3',
    'A00|Amar Opening|Nh3', 'A00|Hungarian Opening|g3', 'A00|Hungarian Opening: Symmetrical Variation|g3 g6',
    'A01|Nimzo-Larsen Attack|b3', 'A01|Nimzo-Larsen Attack: Modern Variation|b3 e5', 'A01|Nimzo-Larsen Attack: Classical Variation|b3 d5',
    'A02|Bird Opening|f4', "A02|Bird Opening: From's Gambit|f4 e5", 'A03|Bird Opening: Dutch Variation|f4 d5',
    'A04|Zukertort Opening|Nf3', 'A04|Zukertort Opening: Sicilian Invitation|Nf3 c5', 'A05|Zukertort Opening: Kingside Fianchetto|Nf3 Nf6 g3',
    'A06|Zukertort Opening: Queen Pawn Defense|Nf3 d5', "A07|King's Indian Attack|Nf3 d5 g3", "A07|King's Indian Attack|Nf3 d5 g3 Nf6 Bg2",
    "A08|King's Indian Attack|Nf3 d5 g3 c5 Bg2", 'A09|Réti Opening|Nf3 d5 c4', 'A09|Réti Opening: Advance Variation|Nf3 d5 c4 d4',
    'A09|Réti Opening: Réti Accepted|Nf3 d5 c4 dxc4',
    'A10|English Opening|c4', 'A10|English Opening: Great Snake Variation|c4 g6', 'A11|English Opening: Caro-Kann Defensive System|c4 c6',
    'A13|English Opening: Agincourt Defense|c4 e6', 'A15|English Opening: Anglo-Indian Defense|c4 Nf6',
    "A16|English Opening: Anglo-Indian Defense, Queen's Knight Variation|c4 Nf6 Nc3", 'A17|English Opening: Anglo-Indian Defense, Hedgehog System|c4 Nf6 Nc3 e6',
    "A20|English Opening: King's English Variation|c4 e5", "A21|English Opening: King's English Variation, Reversed Sicilian|c4 e5 Nc3",
    "A22|English Opening: King's English Variation, Two Knights Variation|c4 e5 Nc3 Nf6", "A25|English Opening: King's English Variation, Reversed Closed Sicilian|c4 e5 Nc3 Nc6",
    'A26|English Opening: Closed, Botvinnik System|c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 e4', 'A28|English Opening: Four Knights System|c4 e5 Nc3 Nc6 Nf3 Nf6',
    'A30|English Opening: Symmetrical Variation|c4 c5', 'A34|English Opening: Symmetrical Variation, Normal Variation|c4 c5 Nc3',
    'A36|English Opening: Symmetrical Variation, Botvinnik System|c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 e4',
    "A40|Queen's Pawn Game|d4", 'A40|Englund Gambit|d4 e5', 'A40|Horwitz Defense|d4 e6', 'A40|English Defense|d4 e6 c4 b6', 'A40|Modern Defense|d4 g6',
    'A41|Old Indian Defense|d4 d6', 'A43|Benoni Defense: Old Benoni|d4 c5', 'A45|Indian Defense|d4 Nf6', 'A45|Trompowsky Attack|d4 Nf6 Bg5',
    'A45|London System|d4 Nf6 Bf4', 'A45|Jobava London System|d4 Nf6 Nc3 d5 Bf4', 'A46|Indian Defense: Knights Variation|d4 Nf6 Nf3',
    'A46|Torre Attack|d4 Nf6 Nf3 e6 Bg5', 'A46|London System|d4 Nf6 Nf3 e6 Bf4', 'A48|London System|d4 Nf6 Nf3 g6 Bf4',
    'A50|Indian Defense: Normal Variation|d4 Nf6 c4', 'A51|Budapest Defense|d4 Nf6 c4 e5', 'A52|Budapest Defense: Rubinstein Variation|d4 Nf6 c4 e5 dxe5 Ng4 Bf4',
    'A53|Old Indian Defense|d4 Nf6 c4 d6', 'A56|Benoni Defense|d4 Nf6 c4 c5', 'A57|Benko Gambit|d4 Nf6 c4 c5 d5 b5', 'A58|Benko Gambit Accepted|d4 Nf6 c4 c5 d5 b5 cxb5 a6',
    'A60|Modern Benoni|d4 Nf6 c4 c5 d5 e6', 'A61|Modern Benoni|d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6',
    'A70|Modern Benoni: Classical Variation|d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6 Nf3',
    'A80|Dutch Defense|d4 f5', 'A81|Dutch Defense: Fianchetto Attack|d4 f5 g3', 'A83|Dutch Defense: Staunton Gambit|d4 f5 e4', 'A84|Dutch Defense|d4 f5 c4',
    "A85|Dutch Defense: Queen's Knight Variation|d4 f5 c4 Nf6 Nc3", 'A87|Dutch Defense: Leningrad Variation|d4 f5 c4 Nf6 g3 g6 Bg2 Bg7 Nf3',
    'A90|Dutch Defense: Classical Variation|d4 f5 c4 Nf6 g3 e6 Bg2', 'A92|Dutch Defense: Stonewall Variation|d4 f5 c4 Nf6 g3 e6 Bg2 Be7 Nf3 O-O O-O d5',
    "B00|King's Pawn Opening|e4", 'B00|Nimzowitsch Defense|e4 Nc6', 'B00|Owen Defense|e4 b6', 'B00|St. George Defense|e4 a6', 'B00|Borg Defense|e4 g5',
    'B01|Scandinavian Defense|e4 d5', 'B01|Scandinavian Defense: Mieses-Kotroc Variation|e4 d5 exd5 Qxd5', 'B01|Scandinavian Defense: Main Line|e4 d5 exd5 Qxd5 Nc3 Qa5',
    'B01|Scandinavian Defense: Gubinsky-Melts Defense|e4 d5 exd5 Qxd5 Nc3 Qd6', 'B01|Scandinavian Defense: Modern Variation|e4 d5 exd5 Nf6',
    'B01|Scandinavian Defense: Portuguese Gambit|e4 d5 exd5 Nf6 d4 Bg4',
    'B02|Alekhine Defense|e4 Nf6', 'B02|Alekhine Defense: Scandinavian Variation|e4 Nf6 Nc3 d5', 'B03|Alekhine Defense: Four Pawns Attack|e4 Nf6 e5 Nd5 d4 d6 c4 Nb6 f4',
    'B03|Alekhine Defense: Exchange Variation|e4 Nf6 e5 Nd5 d4 d6 c4 Nb6 exd6', 'B04|Alekhine Defense: Modern Variation|e4 Nf6 e5 Nd5 d4 d6 Nf3',
    'B06|Modern Defense|e4 g6', 'B06|Modern Defense: Standard Line|e4 g6 d4 Bg7 Nc3 d6', 'B07|Pirc Defense|e4 d6 d4 Nf6', 'B07|Pirc Defense|e4 d6 d4 Nf6 Nc3 g6',
    'B07|Pirc Defense: 150 Attack|e4 d6 d4 Nf6 Nc3 g6 Be3 c6 Qd2', 'B08|Pirc Defense: Classical Variation|e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2',
    'B09|Pirc Defense: Austrian Attack|e4 d6 d4 Nf6 Nc3 g6 f4',
    'B10|Caro-Kann Defense|e4 c6', 'B10|Caro-Kann Defense: Accelerated Panov Attack|e4 c6 c4', 'B10|Caro-Kann Defense: Two Knights Attack|e4 c6 Nc3 d5 Nf3',
    'B12|Caro-Kann Defense: Advance Variation|e4 c6 d4 d5 e5', 'B12|Caro-Kann Defense: Advance Variation, Botvinnik-Carls Defense|e4 c6 d4 d5 e5 c5',
    'B12|Caro-Kann Defense: Advance Variation, Short Variation|e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2', 'B13|Caro-Kann Defense: Exchange Variation|e4 c6 d4 d5 exd5 cxd5',
    'B13|Caro-Kann Defense: Panov Attack|e4 c6 d4 d5 exd5 cxd5 c4', 'B15|Caro-Kann Defense|e4 c6 d4 d5 Nc3', 'B15|Caro-Kann Defense: Main Line|e4 c6 d4 d5 Nc3 dxe4 Nxe4',
    'B17|Caro-Kann Defense: Karpov Variation|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7', 'B18|Caro-Kann Defense: Classical Variation|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5',
    'B19|Caro-Kann Defense: Classical Variation, Main Line|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5',
    'B20|Sicilian Defense|e4 c5', 'B20|Sicilian Defense: Wing Gambit|e4 c5 b4', 'B20|Sicilian Defense: Bowdler Attack|e4 c5 Bc4',
    'B21|Sicilian Defense: Smith-Morra Gambit|e4 c5 d4 cxd4 c3', 'B21|Sicilian Defense: Smith-Morra Gambit Accepted|e4 c5 d4 cxd4 c3 dxc3 Nxc3',
    'B21|Sicilian Defense: Grand Prix Attack|e4 c5 f4', 'B22|Sicilian Defense: Alapin Variation|e4 c5 c3', 'B22|Sicilian Defense: Alapin Variation|e4 c5 c3 Nf6 e5 Nd5 d4 cxd4',
    'B22|Sicilian Defense: Alapin Variation, Barmen Defense|e4 c5 c3 d5 exd5 Qxd5 d4', 'B23|Sicilian Defense: Closed|e4 c5 Nc3',
    'B23|Sicilian Defense: Closed|e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6', 'B23|Sicilian Defense: Grand Prix Attack|e4 c5 Nc3 Nc6 f4',
    'B27|Sicilian Defense: Hyperaccelerated Dragon|e4 c5 Nf3 g6', "B28|Sicilian Defense: O'Kelly Variation|e4 c5 Nf3 a6", 'B29|Sicilian Defense: Nimzowitsch Variation|e4 c5 Nf3 Nf6',
    'B30|Sicilian Defense: Old Sicilian|e4 c5 Nf3 Nc6', 'B30|Sicilian Defense: Rossolimo Variation|e4 c5 Nf3 Nc6 Bb5', 'B31|Sicilian Defense: Rossolimo Variation|e4 c5 Nf3 Nc6 Bb5 g6',
    'B32|Sicilian Defense: Open|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4', 'B32|Sicilian Defense: Löwenthal Variation|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 e5',
    'B33|Sicilian Defense: Sveshnikov Variation|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5',
    'B33|Sicilian Defense: Sveshnikov Variation, Main Line|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5',
    'B34|Sicilian Defense: Accelerated Dragon|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6', 'B36|Sicilian Defense: Accelerated Dragon, Maróczy Bind|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4',
    'B40|Sicilian Defense: French Variation|e4 c5 Nf3 e6', 'B41|Sicilian Defense: Kan Variation|e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6',
    'B44|Sicilian Defense: Taimanov Variation|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6', 'B45|Sicilian Defense: Four Knights Variation|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6',
    'B46|Sicilian Defense: Taimanov Variation|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 a6',
    'B48|Sicilian Defense: Taimanov Variation, English Attack|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6 Qd2',
    'B50|Sicilian Defense: Modern Variations|e4 c5 Nf3 d6', 'B51|Sicilian Defense: Moscow Variation|e4 c5 Nf3 d6 Bb5+',
    'B52|Sicilian Defense: Moscow Variation, Main Line|e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7', 'B53|Sicilian Defense: Chekhover Variation|e4 c5 Nf3 d6 d4 cxd4 Qxd4',
    'B54|Sicilian Defense: Open|e4 c5 Nf3 d6 d4 cxd4 Nxd4', 'B55|Sicilian Defense: Prins Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 f3',
    'B56|Sicilian Defense: Classical Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6', 'B57|Sicilian Defense: Sozin Attack|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bc4',
    'B62|Sicilian Defense: Richter-Rauzer Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bg5', 'B70|Sicilian Defense: Dragon Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6',
    'B72|Sicilian Defense: Dragon Variation, Classical Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 Be2',
    'B75|Sicilian Defense: Dragon Variation, Yugoslav Attack|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3',
    'B76|Sicilian Defense: Dragon Variation, Yugoslav Attack|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6',
    'B80|Sicilian Defense: Scheveningen Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6', 'B81|Sicilian Defense: Scheveningen Variation, Keres Attack|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 g4',
    'B84|Sicilian Defense: Scheveningen Variation, Classical Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 Be2 a6',
    'B90|Sicilian Defense: Najdorf Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'B90|Sicilian Defense: Najdorf Variation, English Attack|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3',
    'B90|Sicilian Defense: Najdorf Variation, Adams Attack|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 h3', 'B92|Sicilian Defense: Najdorf Variation, Opocensky Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2',
    'B94|Sicilian Defense: Najdorf Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5', 'B96|Sicilian Defense: Najdorf Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4',
    'B97|Sicilian Defense: Najdorf Variation, Poisoned Pawn Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Qb6',
    'C00|French Defense|e4 e6', 'C00|French Defense: Knight Variation|e4 e6 Nf3', "C00|French Defense: King's Indian Attack|e4 e6 d3 d5 Nd2",
    'C01|French Defense: Exchange Variation|e4 e6 d4 d5 exd5 exd5', 'C02|French Defense: Advance Variation|e4 e6 d4 d5 e5',
    'C02|French Defense: Advance Variation, Main Line|e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6', 'C03|French Defense: Tarrasch Variation|e4 e6 d4 d5 Nd2',
    'C05|French Defense: Tarrasch Variation, Closed Variation|e4 e6 d4 d5 Nd2 Nf6', 'C07|French Defense: Tarrasch Variation, Open System|e4 e6 d4 d5 Nd2 c5',
    'C10|French Defense: Paulsen Variation|e4 e6 d4 d5 Nc3', 'C10|French Defense: Rubinstein Variation|e4 e6 d4 d5 Nc3 dxe4', 'C11|French Defense: Classical Variation|e4 e6 d4 d5 Nc3 Nf6',
    'C11|French Defense: Steinitz Variation|e4 e6 d4 d5 Nc3 Nf6 e5', 'C13|French Defense: Classical Variation|e4 e6 d4 d5 Nc3 Nf6 Bg5',
    'C15|French Defense: Winawer Variation|e4 e6 d4 d5 Nc3 Bb4', 'C18|French Defense: Winawer Variation, Main Line|e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3',
    "C20|King's Pawn Game|e4 e5", "C20|King's Pawn Game: Wayward Queen Attack|e4 e5 Qh5", "C20|King's Pawn Game: Napoleon Attack|e4 e5 Qf3",
    'C20|Bongcloud Attack|e4 e5 Ke2', 'C20|Alapin Opening|e4 e5 Ne2', 'C20|Portuguese Opening|e4 e5 Bb5',
    'C21|Center Game|e4 e5 d4 exd4', 'C21|Danish Gambit|e4 e5 d4 exd4 c3', 'C22|Center Game: Accepted|e4 e5 d4 exd4 Qxd4 Nc6',
    "C23|Bishop's Opening|e4 e5 Bc4", "C24|Bishop's Opening: Berlin Defense|e4 e5 Bc4 Nf6",
    'C25|Vienna Game|e4 e5 Nc3', 'C25|Vienna Game: Max Lange Defense|e4 e5 Nc3 Nc6', 'C25|Vienna Game: Stanley Variation|e4 e5 Nc3 Nc6 Bc4',
    'C28|Vienna Game: Stanley Variation, Three Knights Variation|e4 e5 Nc3 Nc6 Bc4 Nf6', 'C26|Vienna Game: Falkbeer Variation|e4 e5 Nc3 Nf6',
    'C27|Vienna Game: Frankenstein-Dracula Variation|e4 e5 Nc3 Nf6 Bc4 Nxe4', 'C29|Vienna Game: Vienna Gambit|e4 e5 Nc3 Nf6 f4',
    "C30|King's Gambit|e4 e5 f4", "C30|King's Gambit Declined: Classical Variation|e4 e5 f4 Bc5", "C31|King's Gambit Declined: Falkbeer Countergambit|e4 e5 f4 d5",
    "C33|King's Gambit Accepted|e4 e5 f4 exf4", "C33|King's Gambit Accepted: Bishop's Gambit|e4 e5 f4 exf4 Bc4", "C34|King's Gambit Accepted: King's Knight Gambit|e4 e5 f4 exf4 Nf3",
    "C36|King's Gambit Accepted: Modern Defense|e4 e5 f4 exf4 Nf3 d5", "C37|King's Gambit Accepted: Classical Variation|e4 e5 f4 exf4 Nf3 g5",
    "C39|King's Gambit Accepted: Kieseritzky Gambit|e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5",
    "C40|King's Knight Opening|e4 e5 Nf3", 'C40|Latvian Gambit|e4 e5 Nf3 f5', 'C40|Elephant Gambit|e4 e5 Nf3 d5', 'C40|Damiano Defense|e4 e5 Nf3 f6',
    'C41|Philidor Defense|e4 e5 Nf3 d6', 'C41|Philidor Defense: Exchange Variation|e4 e5 Nf3 d6 d4 exd4', 'C41|Philidor Defense: Hanham Variation|e4 e5 Nf3 d6 d4 Nd7',
    "C42|Petrov's Defense|e4 e5 Nf3 Nf6", "C42|Petrov's Defense: Classical Attack|e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4", "C42|Petrov's Defense: Stafford Gambit|e4 e5 Nf3 Nf6 Nxe5 Nc6",
    "C43|Petrov's Defense: Modern Attack|e4 e5 Nf3 Nf6 d4",
    "C44|King's Knight Opening: Normal Variation|e4 e5 Nf3 Nc6", 'C44|Ponziani Opening|e4 e5 Nf3 Nc6 c3', 'C44|Scotch Game|e4 e5 Nf3 Nc6 d4',
    'C44|Scotch Gambit|e4 e5 Nf3 Nc6 d4 exd4 Bc4', 'C44|Scotch Game: Göring Gambit|e4 e5 Nf3 Nc6 d4 exd4 c3',
    'C45|Scotch Game|e4 e5 Nf3 Nc6 d4 exd4 Nxd4', 'C45|Scotch Game: Classical Variation|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5', 'C45|Scotch Game: Schmidt Variation|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6',
    'C45|Scotch Game: Mieses Variation|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5',
    'C46|Three Knights Opening|e4 e5 Nf3 Nc6 Nc3', 'C47|Four Knights Game|e4 e5 Nf3 Nc6 Nc3 Nf6', 'C47|Four Knights Game: Scotch Variation|e4 e5 Nf3 Nc6 Nc3 Nf6 d4',
    'C48|Four Knights Game: Spanish Variation|e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5', 'C49|Four Knights Game: Double Spanish|e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4',
    'C50|Italian Game|e4 e5 Nf3 Nc6 Bc4', 'C50|Italian Game: Hungarian Defense|e4 e5 Nf3 Nc6 Bc4 Be7', 'C50|Italian Game: Blackburne-Kostić Gambit|e4 e5 Nf3 Nc6 Bc4 Nd4',
    'C50|Italian Game: Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5', 'C50|Italian Game: Giuoco Pianissimo|e4 e5 Nf3 Nc6 Bc4 Bc5 d3',
    'C51|Italian Game: Evans Gambit|e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'C52|Italian Game: Evans Gambit Accepted|e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5',
    'C53|Italian Game: Classical Variation|e4 e5 Nf3 Nc6 Bc4 Bc5 c3', 'C53|Italian Game: Classical Variation, Main Line|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3',
    'C54|Italian Game: Classical Variation, Greco Gambit|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+',
    'C55|Italian Game: Two Knights Defense|e4 e5 Nf3 Nc6 Bc4 Nf6', "C55|Italian Game: Two Knights Defense, Modern Bishop's Opening|e4 e5 Nf3 Nc6 Bc4 Nf6 d3",
    'C56|Italian Game: Scotch Gambit|e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 O-O', 'C57|Italian Game: Two Knights Defense, Knight Attack|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5',
    'C57|Italian Game: Two Knights Defense, Fried Liver Attack|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7',
    'C57|Italian Game: Two Knights Defense, Traxler Counterattack|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5',
    'C58|Italian Game: Two Knights Defense, Polerio Defense|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5',
    'C60|Ruy Lopez|e4 e5 Nf3 Nc6 Bb5', 'C60|Ruy Lopez: Cozio Defense|e4 e5 Nf3 Nc6 Bb5 Nge7', 'C61|Ruy Lopez: Bird Variation|e4 e5 Nf3 Nc6 Bb5 Nd4',
    'C62|Ruy Lopez: Steinitz Defense|e4 e5 Nf3 Nc6 Bb5 d6', 'C63|Ruy Lopez: Schliemann Defense|e4 e5 Nf3 Nc6 Bb5 f5', 'C64|Ruy Lopez: Classical Variation|e4 e5 Nf3 Nc6 Bb5 Bc5',
    'C65|Ruy Lopez: Berlin Defense|e4 e5 Nf3 Nc6 Bb5 Nf6', 'C67|Ruy Lopez: Berlin Defense, Rio Gambit Accepted|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4',
    'C67|Ruy Lopez: Berlin Defense, Berlin Wall|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8',
    'C68|Ruy Lopez: Exchange Variation|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6', 'C69|Ruy Lopez: Exchange Variation|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O',
    'C70|Ruy Lopez: Morphy Defense|e4 e5 Nf3 Nc6 Bb5 a6 Ba4', 'C71|Ruy Lopez: Morphy Defense, Modern Steinitz Defense|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6',
    'C77|Ruy Lopez: Morphy Defense|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6', 'C78|Ruy Lopez: Morphy Defense|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O',
    'C78|Ruy Lopez: Morphy Defense, Arkhangelsk Variation|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O b5 Bb3 Bb7', 'C80|Ruy Lopez: Open Variation|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4',
    'C84|Ruy Lopez: Closed Variation|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7', 'C88|Ruy Lopez: Closed|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3',
    'C89|Ruy Lopez: Marshall Attack|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5', 'C90|Ruy Lopez: Closed|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6',
    'C92|Ruy Lopez: Closed|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3', 'C92|Ruy Lopez: Closed, Zaitsev System|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Bb7',
    'C95|Ruy Lopez: Closed, Breyer Defense|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8',
    'C96|Ruy Lopez: Closed, Chigorin Defense|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7',
    "D00|Queen's Pawn Game|d4 d5", 'D00|Blackmar-Diemer Gambit|d4 d5 e4', 'D00|London System|d4 d5 Bf4', 'D00|London System|d4 d5 Bf4 Nf6 e3 e6 Nf3',
    "D00|Queen's Pawn Game: Chigorin Variation|d4 d5 Nc3", 'D00|Jobava London System|d4 d5 Nc3 Nf6 Bf4', 'D01|Richter-Veresov Attack|d4 d5 Nc3 Nf6 Bg5',
    "D02|Queen's Pawn Game: Zukertort Variation|d4 d5 Nf3", 'D02|London System|d4 d5 Nf3 Nf6 Bf4', 'D02|London System|d4 d5 Nf3 Nf6 Bf4 e6 e3',
    'D03|Torre Attack|d4 d5 Nf3 Nf6 Bg5', 'D04|Colle System|d4 d5 Nf3 Nf6 e3', 'D05|Colle System|d4 d5 Nf3 Nf6 e3 e6 Bd3',
    "D06|Queen's Gambit|d4 d5 c4", "D07|Queen's Gambit Declined: Chigorin Defense|d4 d5 c4 Nc6", "D08|Queen's Gambit Declined: Albin Countergambit|d4 d5 c4 e5",
    'D10|Slav Defense|d4 d5 c4 c6', 'D10|Slav Defense: Exchange Variation|d4 d5 c4 c6 cxd5 cxd5', 'D11|Slav Defense: Modern Line|d4 d5 c4 c6 Nf3',
    'D12|Slav Defense: Quiet Variation|d4 d5 c4 c6 Nf3 Nf6 e3 Bf5', 'D15|Slav Defense: Three Knights Variation|d4 d5 c4 c6 Nf3 Nf6 Nc3',
    'D15|Slav Defense: Chameleon Variation|d4 d5 c4 c6 Nf3 Nf6 Nc3 a6', 'D16|Slav Defense: Alapin Variation|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4',
    'D17|Slav Defense: Czech Variation|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5', 'D18|Slav Defense: Czech Variation, Classical System|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3',
    "D20|Queen's Gambit Accepted|d4 d5 c4 dxc4", "D20|Queen's Gambit Accepted: Central Variation|d4 d5 c4 dxc4 e4", "D21|Queen's Gambit Accepted|d4 d5 c4 dxc4 Nf3",
    "D24|Queen's Gambit Accepted|d4 d5 c4 dxc4 Nf3 Nf6 Nc3", "D26|Queen's Gambit Accepted: Classical Defense|d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5",
    "D30|Queen's Gambit Declined|d4 d5 c4 e6", "D31|Queen's Gambit Declined: Queen's Knight Variation|d4 d5 c4 e6 Nc3", 'D32|Tarrasch Defense|d4 d5 c4 e6 Nc3 c5',
    'D34|Tarrasch Defense: Classical Variation|d4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6 Bg2 Be7 O-O O-O',
    "D35|Queen's Gambit Declined: Exchange Variation|d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5", "D37|Queen's Gambit Declined: Harrwitz Attack|d4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4",
    "D38|Queen's Gambit Declined: Ragozin Defense|d4 d5 c4 e6 Nc3 Nf6 Nf3 Bb4", 'D43|Semi-Slav Defense|d4 d5 c4 e6 Nc3 Nf6 Nf3 c6',
    'D44|Semi-Slav Defense: Botvinnik Variation|d4 d5 c4 e6 Nc3 Nf6 Nf3 c6 Bg5 dxc4', 'D45|Semi-Slav Defense: Normal Variation|d4 d5 c4 e6 Nc3 Nf6 Nf3 c6 e3',
    'D45|Semi-Slav Defense: Stoltz Variation|d4 d5 c4 e6 Nc3 Nf6 Nf3 c6 e3 Nbd7 Qc2', 'D46|Semi-Slav Defense: Main Line|d4 d5 c4 e6 Nc3 Nf6 Nf3 c6 e3 Nbd7 Bd3',
    'D47|Semi-Slav Defense: Meran Variation|d4 d5 c4 e6 Nc3 Nf6 Nf3 c6 e3 Nbd7 Bd3 dxc4 Bxc4 b5',
    "D50|Queen's Gambit Declined: Modern Variation|d4 d5 c4 e6 Nc3 Nf6 Bg5", "D52|Queen's Gambit Declined: Cambridge Springs Defense|d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 e3 c6 Nf3 Qa5",
    "D53|Queen's Gambit Declined|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7", "D55|Queen's Gambit Declined: Neo-Orthodox Variation|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6",
    "D58|Queen's Gambit Declined: Tartakower Defense|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6",
    "D60|Queen's Gambit Declined: Orthodox Defense|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7",
    'D70|Neo-Grünfeld Defense|d4 Nf6 c4 g6 f3 d5', 'D80|Grünfeld Defense|d4 Nf6 c4 g6 Nc3 d5',
    'D85|Grünfeld Defense: Exchange Variation|d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7',
    'D86|Grünfeld Defense: Exchange Variation, Classical Variation|d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Bc4',
    'D90|Grünfeld Defense: Three Knights Variation|d4 Nf6 c4 g6 Nc3 d5 Nf3', 'D93|Grünfeld Defense: Three Knights Variation, Hungarian Attack|d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Bf4',
    'D97|Grünfeld Defense: Russian Variation|d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3',
    'E00|Indian Defense: East Indian Defense|d4 Nf6 c4 e6', 'E00|Catalan Opening|d4 Nf6 c4 e6 g3', 'E01|Catalan Opening: Closed|d4 Nf6 c4 e6 g3 d5 Bg2',
    'E04|Catalan Opening: Open Defense|d4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3', 'E06|Catalan Opening: Closed Variation|d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3',
    'E10|Indian Defense: Anti-Nimzo-Indian|d4 Nf6 c4 e6 Nf3', 'E11|Bogo-Indian Defense|d4 Nf6 c4 e6 Nf3 Bb4+', "E12|Queen's Indian Defense|d4 Nf6 c4 e6 Nf3 b6",
    "E15|Queen's Indian Defense: Fianchetto Variation|d4 Nf6 c4 e6 Nf3 b6 g3", "E15|Queen's Indian Defense: Fianchetto Variation, Nimzowitsch Variation|d4 Nf6 c4 e6 Nf3 b6 g3 Ba6",
    "E17|Queen's Indian Defense: Fianchetto Variation, Traditional Variation|d4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7",
    'E20|Nimzo-Indian Defense|d4 Nf6 c4 e6 Nc3 Bb4', 'E21|Nimzo-Indian Defense: Three Knights Variation|d4 Nf6 c4 e6 Nc3 Bb4 Nf3',
    'E24|Nimzo-Indian Defense: Sämisch Variation|d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3', 'E32|Nimzo-Indian Defense: Classical Variation|d4 Nf6 c4 e6 Nc3 Bb4 Qc2',
    'E34|Nimzo-Indian Defense: Classical Variation, Noa Variation|d4 Nf6 c4 e6 Nc3 Bb4 Qc2 d5', 'E40|Nimzo-Indian Defense: Normal Variation|d4 Nf6 c4 e6 Nc3 Bb4 e3',
    'E41|Nimzo-Indian Defense: Hübner Variation|d4 Nf6 c4 e6 Nc3 Bb4 e3 c5 Bd3 Nc6', 'E46|Nimzo-Indian Defense: Normal Variation|d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O',
    'E48|Nimzo-Indian Defense: Normal Variation, Rubinstein System|d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5',
    "E60|King's Indian Defense|d4 Nf6 c4 g6", "E61|King's Indian Defense|d4 Nf6 c4 g6 Nc3 Bg7", "E62|King's Indian Defense: Fianchetto Variation|d4 Nf6 c4 g6 Nc3 Bg7 Nf3 d6 g3",
    "E70|King's Indian Defense: Normal Variation|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6", "E73|King's Indian Defense: Averbakh Variation|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Be2 O-O Bg5",
    "E76|King's Indian Defense: Four Pawns Attack|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4", "E80|King's Indian Defense: Sämisch Variation|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3",
    "E90|King's Indian Defense: Normal Variation|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3", "E92|King's Indian Defense: Petrosian Variation|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 d5",
    "E92|King's Indian Defense: Exchange Variation|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 dxe5 dxe5 Qxd8 Rxd8",
    "E97|King's Indian Defense: Orthodox Variation, Classical System|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6",
    "E99|King's Indian Defense: Orthodox Variation, Classical System, Main Line|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7"
  ];

  var built = null;

  // positions: key -> {name, eco, next: {uci: count}}
  function build() {
    if (built) return built;
    var positions = {}, errors = [];
    DATA.forEach(function (row) {
      var parts = row.split('|');
      var eco = parts[0], name = parts[1], sans = parts[2].split(' ');
      var pos = new PSChess.Position();
      var key = pos.key();
      positions[key] = positions[key] || { next: {} };
      for (var i = 0; i < sans.length; i++) {
        var m = pos.parseMove(sans[i]);
        if (!m) { errors.push(row + ' @ ' + sans[i]); return; }
        var entry = positions[key];
        entry.next[m.uci()] = (entry.next[m.uci()] || 0) + 1;
        pos.makeMove(m);
        key = pos.key();
        positions[key] = positions[key] || { next: {} };
      }
      var last = positions[key];
      if (!last.name || last.depth > sans.length) { last.name = name; last.eco = eco; last.depth = sans.length; }
    });
    built = { positions: positions, errors: errors };
    return built;
  }

  function isBook(key) { return !!build().positions[key]; }

  // Name of the opening reached by a list of position keys (deepest named position wins).
  function nameFor(keys) {
    var P = build().positions, best = null;
    for (var i = 0; i < keys.length; i++) {
      var e = P[keys[i]];
      if (!e) break;
      if (e.name) best = { name: e.name, eco: e.eco, ply: i };
    }
    return best;
  }

  // Weighted random book move for the current position (UCI), or null.
  function pick(pos, rand, opts) {
    opts = opts || {};
    var e = build().positions[pos.key()];
    if (!e) return null;
    var moves = Object.keys(e.next);
    if (!moves.length) return null;
    var weights = moves.map(function (u) { return Math.pow(e.next[u], opts.power || 1.3); });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = (rand || Math.random)() * total;
    for (var i = 0; i < moves.length; i++) { r -= weights[i]; if (r <= 0) return moves[i]; }
    return moves[moves.length - 1];
  }

  return { build: build, isBook: isBook, nameFor: nameFor, pick: pick, count: function () { return DATA.length; } };
})();
