# AquaMOTU | 90-second walkthrough

**Opening · 15 seconds**

A marine survey can contain DNA that has no match in its reference library. How much biodiversity information do we lose if we discard those reads? AquaMOTU keeps those reads visible. We can test that idea with a small, controlled fish survey.

**Overview · 20 seconds**

The survey uses public fish barcodes and simulated counts across three depths. Of 3,112 inputs, 40 failed quality checks. We retained 3,072 reads and assigned 2,752 to candidate fish labels. The other 320 reads still contribute to the diversity results.

**Groups for review · 20 seconds**

Open M005. This group has 276 reads across all three stations. Close the dialog and point out the 44 reads in M007. We deliberately withheld two known fish from the panel. Both appear here without a forced label. The experiment illustrates why an unknown group alone cannot prove a species is new.

**Compare sites · 20 seconds**

Silver hake rises from 17.5% of retained reads on the shelf to 50.6% on the upper slope. The upper slope also has fewer molecular groups, five compared with seven on the shelf. These are simulated read proportions. We cannot infer how many fish live there.

**Export · 15 seconds**

Open the export menu and select Read evidence CSV. Every read has a quality decision, and retained reads have their molecular group and matching decision. The next scientific milestone is independent validation with real, labelled deep-sea samples.

## Questions to expect

**Where is the AI?** A small two-hidden-layer network predicts a candidate from sequence features. For imperfect matches it must agree with the barcode comparison. A separate unsupervised step groups reads even if no reference exists.

**How do you avoid inflated accuracy claims?** Report the withheld-species test as a controlled demonstration. The simulated reads use the same source material as the panel for known fish. The prototype has no estimate of accuracy on an unseen cruise.

**What can fail?** The limited panel may miss real taxa. Short or shifted fragments can make one species appear as several groups. Sampling and amplification biases can change read shares.

**How does the demo work without internet?** All barcode data, model weights and code ship together. Open dist/index.html from the extracted folder and the sample loads immediately.
