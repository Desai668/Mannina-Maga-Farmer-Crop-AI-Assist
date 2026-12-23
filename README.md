# Farmer Crop Assistant | Python 3.15.2
Adapted from https://github.com/Desai668/Mannina-Maga-Farmer-Crop-AI-Assist (MIT).

## Windows 11, standard x64 CPython 3.15.2
Extract into a fresh folder under C:\Projects. Do not run inside a ZIP or copy your old virtual environment. Double-click Start_Windows.bat. When Flask starts, visit http://127.0.0.1:5000 and click Explore the demo farm. Stop with Ctrl+C. The launcher uses a separate .venv315 and bundled Windows x64 wheels from PyPI. A local demo needs no internet. Live services need internet. Existing user accounts and locally stored records are not included.

## PowerShell in the folder containing app.py
    python --version
    python -m venv .venv315
    .\.venv315\Scripts\python.exe -m pip install --no-index --find-links wheels --only-binary=:all: -r requirements.txt
    .\.venv315\Scripts\python.exe app.py

If python points to another version, create the environment using py -3.15 -m venv .venv315 instead. On other platforms use a clean environment and python -m pip install -r requirements.txt from PyPI. Run python -m unittest test_planner with the same interpreter.

## Market ranking and risk demonstration
The ranking uses the latest matching modal price, saleable quintals and full cultivation cost. Each route starts with the transport cost from the main form. Enter realistic costs for each trip. Changes in the ranking table affect the ranking only, and reset when you calculate again. Imported records must share the selected trading day, commodity, grade and variety. The target price shows how many offers qualify. The profit goal uses the selected plan costs. Download CSV exports the ranking. The scenario table uses the test price or the first harvest forecast, keeping costs fixed. Demo prices are simulated.

## Optional training only
Runtime inference uses portable_model.py and models/yield_model.json. The bundled 240-tree gradient boosting model was exported from the original trained model. No scikit-learn, pandas, NumPy or joblib installation is needed to run the app. All 4,400 rows in the sample CSV matched the original predictions exactly in the conversion check. That verifies the conversion, not agricultural accuracy. To train a different model, back up models/ first. In a separate Python 3.15 environment with internet install requirements-training.txt, then run build_bundled_model.py for calibration or train_official_model.py for a cleaned CSV. Both overwrite the model and metadata. Optional training dependencies are not bundled.

## Classroom demo
Use maize, 115–120 days, 1 acre, 20 quintals/acre, no loss, ₹35000 total farming cost, ₹1000 transport and ₹2000 test price. Calculate. Change yield to 16 and repeat. Net goes from +4000 to -4000. Clear test price to compare estimated sale dates. Print / Save PDF uses the browser print dialog. Last form inputs persist per account in that browser. A new guest session starts fresh. Open Crop Yield, submit inputs and return to Harvest planner to transfer the prediction. Run Soil Lab first to prefill pH on a fresh plan. Language selection covers the core screens and primary planner labels. Some technical annotations and reports remain English.

## Real prices
Get an authorised API key for https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi . In PowerShell set $env:DATA_GOV_IN_KEY="your-key" before running app.py. Keep keys private. Local app.py starts a daily worker (hourly retry, IST). Refresh the planner after import. For a hosted WSGI service schedule python markets.py daily instead, configure SECRET_KEY and persistent DATA_DIR. The built-in server is intended for local use. Verify a successful import in the terminal. No successful live government response was available during development.

Import historical files with python markets.py "path/to/history.csv". Use UTF-8 CSV headers as shown in data/market_columns.csv, Karnataka rows only, ISO or DD/MM/YYYY dates, prices in INR per quintal. Verify the source and units before import. Repeated rows for a series and day replace the old quote. The dropdown groups identical commodity/district/market/variety/grade names. Use matching English commodity names. The nine demo markets (Haveri, Gadag, Davangere, Hubballi, Bijapur, Bengaluru, Mandya, Shivamogga and Chikkamagalur) use simulated records kept separate from imported prices. Choose a market and click Calculate harvest. Compare it with any of the other eight under Compare transport costs. API snapshots alone do not supply several seasons of training data. Missing dates are chart gaps. Daily prices are wholesale observations, not sale guarantees.

## How to interpret the estimates
The supplied GradientBoostingRegressor is rebuilt by build_bundled_model.py using synthetic records.  Use train_official_model.py only after preparing validated training data. The price estimator is separate. It scales the last 30-day median by median historical harvest-to-sowing price ratios. It requires eight recent quotes, two earlier seasonal ratios and at least two retrospective tests. No forecast is shown for stale or insufficient data. The error band is the largest observed absolute error, not a confidence interval. Thin trading and changes in market conditions can invalidate the estimate. Future dates use today's available records.

Maturity values are editable examples, not local advice. Maize MAH-14-138 duration source https://www.uasbangalore.edu.in/wp-content/uploads/2024/10/2021-22-varieties.pdf . Weather via https://open-meteo.com/ requires internet. Risk checks use illustrative pH and seasonal rainfall ranges, a near-term rain flag and financial scenarios. Consult local experts before real planting decisions.
