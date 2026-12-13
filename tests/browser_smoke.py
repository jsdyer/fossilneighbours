"""Exercise the built explorer at a project subpath in Chromium."""
from functools import partial
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        # The hub supplies the common metrics script at the origin root.
        (Path(temporary) / "assets").mkdir()
        (Path(temporary) / "assets/tool-metrics.js").write_text("")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                url = f"http://127.0.0.1:{server.server_port}/example-tool/"
                snapshot = json.loads((ROOT / "dist/data/records.json").read_text())
                page.goto(url)
                page.locator("#focus-name").filter(has_text="Coal Mine Point").wait_for()
                assert f"{len(snapshot['presets']['Joggins'])} collections" in page.locator("#totals").inner_text()
                page.locator("#search").fill("Hylonomus")
                assert page.locator("#records article").count() > 0
                assert page.locator("#records article").count() < 15
                page.locator("#scope").select_option("formation")
                page.locator("#age").fill("318")
                assert page.locator("#records article").count() > 0
                page.locator("#age").fill("80")
                assert page.locator("#records article").count() == 0
                page.locator("#formation").select_option("Haslam")
                assert page.locator("#province").text_content() == "British Columbia"
                page.locator("#environment").check()
                page.locator("#peers button").first.click()
                assert page.locator("#return").is_visible()
                page.locator("#return").click()
                page.locator("#formation").select_option("Joggins")
                page.goto(url)
                expect(page.locator("#explorer")).to_be_visible()
                page.screenshot(path=str(screenshots / "desktop.png"))
                page.set_viewport_size({"width": 390, "height": 844})
                overflow = page.evaluate("""() => [...document.querySelectorAll('body *')]
                    .filter(e => e.getBoundingClientRect().right > innerWidth + 1)
                    .map(e => [e.tagName, e.id, e.className, e.getBoundingClientRect().width])""")
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), overflow
                page.screenshot(path=str(screenshots / "mobile.png"))
                example = page.locator(".example-name a")
                box = example.bounding_box()
                assert box and 0 <= box["y"] <= box["y"] + box["height"] < 844
                example_path = example.get_attribute("href")
                example.click()
                expect(page.get_by_role("heading",level=1)).to_contain_text("Coal Mine Point")
                expect(page.locator("main")).to_contain_text("Hylonomus lyelli")
                expect(page.locator("#literature")).to_have_text("Source literature")
                page.screenshot(path=str(screenshots / "mobile-collection.png"))
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.get_by_role("link",name="Age neighbours",exact=True).click()
                peer_link = page.locator("#neighbours ~ ul.profile-list").first.locator("a").first
                peer_path = peer_link.get_attribute("href")
                peer_id = int(peer_path.rstrip("/").split("/")[-1])
                peer_name = peer_link.text_content()
                peer_link.click()
                expect(page.get_by_role("heading",level=1)).to_contain_text(peer_name)
                page.get_by_role("link",name="Explore this collection’s occurrence records").click()
                expect(page.locator("#examining")).to_contain_text(peer_name)
                expect(page.locator("#active-profile a")).to_have_attribute("href", f"./records/collections/{peer_id}/")
                assert page.locator("#records article").count() == sum(row["col"] == peer_id for row in snapshot["occurrences"])
                page.goto(url + "records/formations/haslam/")
                page.get_by_role("link",name="Search the Haslam occurrence records").click()
                expect(page.locator("#formation")).to_have_value("Haslam")
                expect(page.locator("#scope")).to_have_value("formation")
                page.goto(url)
                page.get_by_role("link",name="Find Hylonomus in this collection").click()
                expect(page.locator("#search")).to_have_value("Hylonomus")
                expect(page.locator("#record-count")).to_contain_text("published identification")
                page.goto(url)
                page.locator(".starters a").first.click()
                expect(page.locator("#story")).to_contain_text("early reptile")
                page.locator("#records summary").first.click()
                expect(page.locator("#records details[open]")).to_contain_text("Reported as")
                page.locator("#clear").click()
                page.fill("#search","snail")
                expect(page.locator("#records")).to_contain_text("Dendropupa")
                page.locator('#timeline button[value="Haslam"]').click()
                expect(page.locator("#formation")).to_have_value("Haslam")
                expect(page.locator("#finds")).to_contain_text("marine reptile")
                page.goto(url)
                page.locator(".starters a").nth(1).click()
                expect(page.locator("#story")).to_contain_text("Puntledge River")
                expect(page.locator("#records")).to_contain_text("Traskasaura sandrae")
                page.goto(url)
                page.locator(".starters a").last.click()
                expect(page.locator("#n-query")).to_have_value("Albertosaurus")
                expect(page.locator("#n-results")).to_contain_text("meat-eating dinosaur")
                page.set_viewport_size({"width":320,"height":780})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.screenshot(path=str(screenshots / "nearby.png"))
                page.get_by_role("button",name="Clear name and age").click()
                expect(page.locator("#n-query")).to_have_value("")
                page.locator("#n-place").select_option("")
                assert page.locator("#n-lat").is_visible()
                page.goto(url)
                expect(page.locator("#explorer")).to_be_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                static = browser.new_page(java_script_enabled=False, viewport={"width":390,"height":844})
                static.goto(url)
                static.get_by_role("link",name="Browse all fossil profiles").click()
                expect(static.get_by_role("heading",level=1)).to_contain_text("Canadian fossil collection")
                static.get_by_role("link",name="Joggins Formation",exact=True).click()
                expect(static.locator("main")).to_contain_text("accepted taxa")
                assert static.get_by_role("link",name="explore the Joggins coal seams",exact=False).get_attribute("href") == "https://coolcode.ca/coalbelow/"
                static.get_by_role("link",name="Coal Mine Point",exact=False).first.click()
                expect(static.get_by_role("heading",level=1)).to_contain_text("Coal Mine Point")
                assert static.locator("link[rel=canonical]").get_attribute("href") == "https://coolcode.ca/fossilneighbours/" + example_path.removeprefix("./")
                page.goto(url + "nearby/?place=drumheller")
                expect(page.locator("#n-status")).to_contain_text("matching collections")
                page.fill("#n-query","Albertosaurus")
                page.get_by_role("button",name="Find fossil collections").click()
                expect(page.locator("#n-results tbody tr").first).to_be_visible()
                page.fill("#n-query","no-such-fossil-99272")
                page.get_by_role("button",name="Find fossil collections").click()
                expect(page.locator("#n-status")).to_contain_text("No collections")
                static.goto(url)
                static.locator('.hero a[href="./records/famous/t-rex/"]').click()
                site = static.locator('#collection-54105')
                site.locator('summary').click()
                expect(site.get_by_text('Unionidae · Freshwater mussels')).to_be_visible()
                site.get_by_role('link', name='Triceratops', exact=True).click()
                expect(static.locator('h1')).to_contain_text('Triceratops')
                static.get_by_text('All featured fossils').first.click()
                assert static.locator('.famous a').count() >= 13
                static.set_viewport_size({'width':320,'height':780})
                assert static.evaluate('document.documentElement.scrollWidth <= innerWidth')
                static.screenshot(path=str(screenshots / 'featured-mobile.png'))
                static.goto(url+"records/nearby/ottawa/")
                expect(static.get_by_role("heading",level=1)).to_contain_text("Ottawa")
                expect(static.locator("main")).to_contain_text("Frequently recorded fossil names")
                assert static.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                calls=[]
                def macro(route):
                    calls.append(route.request.url)
                    data={"success":{"v":2,"license":"CC-BY 4.0","data":[
                       {"map_id":101,"source_id":1,"name":"Example unit","scale":"medium","b_age":323.2,"t_age":298.9},
                       {"map_id":102,"source_id":1,"name":"Other unit","scale":"small","b_age":12.0,"t_age":0}
                    ],"refs":{"1":"Test map source"}}}
                    route.fulfill(json=data,headers={"Access-Control-Allow-Origin":"*"})
                page.route("https://macrostrat.org/**",macro)
                page.goto(url+"#rocks-28069")
                expect(page.locator("#rock-site")).to_have_value("28069")
                assert not calls
                page.click("#rock-go")
                expect(page.locator("#rock-data")).to_contain_text("Test map source")
                assert len(calls)==2
                page.select_option("#unit-1","1")
                expect(page.locator("#rock-insight")).to_contain_text("No overlap")
                page.fill("#rock-query","Traskasaura")
                expect(page.locator("#rock-count")).to_contain_text("matches")
                assert len(calls)==2
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.screenshot(path=str(screenshots / "rock-maps.png"))
                page.locator("#rocks a").first.click()
                expect(page.locator("#explorer")).to_be_visible()
                page.click("#age-tab")
                expect(page.locator("#age-info")).to_contain_text("Horseshoe Canyon Formation")
                expect(page.locator("#age-bars button")).to_have_count(31)
                page.locator("#age-bars button").nth(10).click()
                expect(page.locator("#age-slice")).to_be_checked()
                page.select_option("#age-place","halifax")
                expect(page.locator("#age-info")).to_contain_text("Halifax Formation")
                assert len(calls)==2
                page.fill("#age-query","no-such-fossil-99272")
                expect(page.locator("#age-summary")).to_contain_text("No matches")
                page.fill("#age-query","")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.screenshot(path=str(screenshots / "age-mobile.png"))
                assert not errors, errors
                browser.close()
            print("Browser checks passed: source records, connected age peers, restored search, mobile profiles and the script-free directory")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
