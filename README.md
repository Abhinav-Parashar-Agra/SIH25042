AquaMOTU
A browser-based prototype for analysing marine environmental DNA (eDNA)
Smart India Hackathon 2025 · Problem statement SIH25042
Ministry of Earth Sciences · Centre for Marine Living Resources and Ecology

AquaMOTU accepts fish COI DNA reads, compares them with a small specimen reference panel, groups similar reads that remain unresolved, and summarizes observed biodiversity across sampling sites.
The problem
Environmental DNA is genetic material collected from environmental samples such as water or sediment. Researchers sequence selected marker regions and compare the resulting reads with reference sequences to investigate which organisms may be present.

Deep-sea organisms are not equally represented in reference collections. A read without a close reference match can remain unidentified, and removing unidentified reads can change a community summary. AquaMOTU demonstrates a workflow that keeps these reads visible and groups similar sequences for review.
What the prototype does
- Reads FASTA and Phred+33 FASTQ files, one file per sampling site.
- Checks DNA characters, sequence length and mean FASTQ quality.
- Collapses identical reads, including reverse-complement duplicates, during computation while retaining their original counts.
- Creates strand-independent five-mer (k-mer) feature profiles.
- Runs a small neural network with ReLU hidden layers to predict one of the panel categories.
- Checks candidate identifications against reference sequences using an indexed seven-mer search and full-read ungapped identity.
- Leaves reads unassigned when identity, separation or model-agreement rules are not met.
- Groups similar sequences into molecular operational taxonomic units (MOTUs), including groups with no panel label.
- Calculates relative read abundance, observed MOTU richness, Shannon diversity, Simpson diversity and Bray-Curtis dissimilarity between sites.
- Uses principal component analysis (PCA) to project sequence feature profiles onto a two-dimensional view.
- Provides an interactive dashboard, searchable read-level evidence, CSV downloads and a printable report.
Technology
- HTML5 and CSS3 define the page structure, responsive layout and visual styling.
- JavaScript parses uploaded files and runs sequence processing, model inference, grouping, diversity calculations and dashboard interactions in the browser.
- SVG and Canvas draw the charts and decorative header artwork.
- Python prepares the simulated training fragments and fits the MLP.
- NumPy builds and normalizes numerical k-mer profiles during training.
- scikit-learn provides the MLP classifier.
- Node.js runs the automated test suite.
The deployed browser application includes the model parameters and reference panel as local project files. It does not send uploaded sample sequences to an external analysis service.
Analysis workflow
1. Input. Select one to eight FASTA or FASTQ files. Each file is treated as a separate site.
2. Quality checks. Reads must be 80–655 bases, contain only A, C, G and T, and have a mean Phred score of at least Q20 when quality scores are present.
3. Feature extraction. Every retained sequence is converted into normalized counts of 1,024 possible five-base patterns. Reverse-complement patterns are treated consistently.
4. Candidate prediction. A Python-trained multilayer perceptron (MLP) predicts among the 12 reference-panel classes. It has hidden layers of 48 and 24 units with ReLU activation.
5. Reference evidence. A seven-mer index proposes possible ungapped alignments on both DNA strands. The full read is checked at candidate offsets. The dashboard can show identity evidence from 95%; an assigned candidate needs at least 98% identity, a lead of at least one percentage point over the next reference, and agreement with the network for imperfect matches. Exact best matches may be accepted directly. Identity is a sequence comparison, not a calibrated probability.
6. MOTU grouping. Unique sequences are ordered by descending read count, with a lexical sequence tie-break. Each sequence joins the first equal-length representative within 3% mismatches on either strand, or starts a new group. This greedy similarity rule does not use taxonomic labels.
7. Diversity and display. Read counts are restored for each site. Diversity metrics use retained reads, including unresolved groups. PCA provides a compact visualization of the five-mer profiles.
Reference data
The fixed panel contains 12 fish COI specimen barcodes from the U.S. FDA Reference Standard Sequence Library for Seafood Identification. Each record in dist/panel.js includes its scientific name, common name, specimen identifier, voucher details where available, and source URL.

Two additional fish records are kept out of the panel and used as withheld examples. The panel is deliberately small and fish-focused. It does not represent all marine life, all deep-sea eukaryotes, or other marker genes such as 18S.
Demonstration data and results
The built-in example contains simulated reads from three fictional sites: shelf, shelf break and upper slope. It uses five panel species and two reference species withheld from classification. The site names, depths and counts are illustrative, not field observations.
Demonstration measure	Result
Input reads	3,112
Reads retained	3,072
Quality exclusions	40
Panel-supported candidate assignments	2,752
Unassigned reads	320
Observed MOTU richness	7
Shannon index	1.697
Simpson diversity	0.786
The 89.6% assignment rate is the share of retained reads given a candidate panel label. It is not a measured classification accuracy. The simulated test shows the application workflow and how withheld reference groups remain unresolved. It does not establish performance on independent field samples.
Diversity measures
For group proportions pᵢ, the prototype calculates:
- Richness: number of observed MOTUs.
- Shannon diversity: H = −Σ pᵢ ln(pᵢ).
- Simpson diversity: 1 − Σ pᵢ².
- Bray-Curtis dissimilarity: one half the sum of absolute differences between normalized group proportions at two sites.
Relative abundance in the dashboard means the proportion of retained DNA reads assigned to a category. Read proportions can differ from organism abundance because sampling, amplification and sequencing can affect which DNA is detected.
Run the application
Offline browser version
Extract the project files and open AquaMOTU.html in a current desktop browser. This standalone file includes the interface, model parameters and reference panel. It does not require an account, API key, server or network connection.

Alternatively, open dist/index.html while keeping the files in dist/ together. The browser edition has no Python runtime dependency.
Sample files
The samples/ directory contains one example file per fictional site. Select all three files together in this order:
1. S01-Shelf.fasta
2. S02-Shelf-break.fastq
3. S03-Upper-slope.fasta
The FASTQ example includes low-quality reads to demonstrate filtering. The application labels the selected files S01, S02 and S03 in upload order.
Browser limits
- Up to 8 sample files.
- Up to 12 MB combined.
- Up to 25,000 input records.
- Up to 1,200 unique retained sequences.
- Single-end fish COI reads from comparable regions and starting positions.
Paired-end reads from one site should be merged before upload. The current interface treats each uploaded file as a separate site.
Rebuild the model (optional)
The browser app already includes the trained model. Rebuilding it requires Python with NumPy 2.3.5 and scikit-learn 1.8.0:
python -m pip install -r requirements.txt
python train.py
train.py creates 360 simulated fragments per reference class, for 4,320 training examples total. Fragment lengths vary; a small number of substitutions are introduced. A fixed random seed makes the training examples repeatable. Training writes the resulting weights to dist/model.js.
Project files
Path	Purpose
AquaMOTU.html	Self-contained offline application
dist/index.html	Browser application document
dist/style.css	Layout and visual styling
dist/ui.js	Dashboard, interactions and exports
dist/engine.js	File parsing, feature extraction, prediction, reference checks, grouping and diversity calculations
dist/panel.js	Reference panel and withheld examples
dist/model.js	Trained network parameters used by the browser
train.py	Optional Python model-training script
samples/	Simulated FASTA and FASTQ demonstration files
tests/survey.test.js	Automated analysis and input-validation checks
tests/checks.json	Additional reference records used in checks
DEMO.md	Short presentation walkthrough
Checks
With Node.js 22 or later, run:
node --test tests/survey.test.js
The checks cover file parsing, quality decisions, reverse-complement handling, reference matching, withheld examples, diversity calculations and reproducibility of the demonstration totals.
Limitations and next work
This is a demonstration prototype, not a validated research pipeline. Its fixed panel has only 12 fish species. It does not identify every marine organism or handle markers beyond its COI reference panel. The simulated fragments are derived from the same reference barcodes used by the system, so the demonstration cannot estimate performance on independent samples. Greedy equal-length grouping may split related reads or combine distinct taxa. A missing match or a separate MOTU is not proof of a new species.

Before scientific use, the workflow needs testing on labelled expedition samples and broader, marker-specific marine references. Further development should address negative controls, contamination, chimeric reads, indels, paired-end merging, reference-database coverage, independent performance evaluation and comparisons with established sequence-analysis pipelines.
Sources
- FDA, Reference Standard Sequence Library for Seafood Identification.
- Shannon, C. E. “A Mathematical Theory of Communication.” Bell System Technical Journal 27 (1948): 379–423. https://doi.org/10.1002/j.1538-7305.1948.tb01338.x.
- Simpson, E. H. “Measurement of Diversity.” Nature 163 (1949): 688. https://doi.org/10.1038/163688a0.
- Deagle, B. E. et al. “Counting with DNA in Metabarcoding Studies: How Should We Convert Sequence Reads to Dietary Data?” Molecular Ecology 28 (2019): 391–406. https://doi.org/10.1111/mec.14734.
- SciPy, Bray-Curtis dissimilarity.
