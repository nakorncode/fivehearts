use slint::{ModelRc, SharedString, StandardListViewItem, VecModel};

slint::slint! {
    import { StandardTableView } from "std-widgets.slint";

    export component App inherits Window {
        title: "fivehearts-ui-slint";
        width: 900px;
        height: 600px;

        in property <[[StandardListViewItem]]> rows;

        StandardTableView {
            x: 0px;
            y: 0px;
            width: root.width;
            height: root.height;
            columns: [
                { title: "#", width: 60px },
                { title: "Title", width: 300px },
                { title: "Artist", width: 170px },
                { title: "Hearts", width: 100px },
                { title: "Views", width: 120px },
            ];
            rows: root.rows;
        }
    }
}

const SAMPLES: [(&str, &str); 6] = [
    ("ที่นี่ที่เดิม น้ำตาผู้หญิง", "ปั๊มป์ ฟ้าใส"),
    ("อยู่ต่อเลยได้ไหม", "สิงโต นำโชค"),
    ("ฝั่งฝัน ปิ๊งรัก", "บอดี้สแลม"),
    ("夜に駆ける", "YOASOBI"),
    ("アイドル", "YOASOBI"),
    ("Bohemian Rhapsody", "Queen"),
];

fn main() -> Result<(), slint::PlatformError> {
    let app = App::new()?;

    let rows: Vec<ModelRc<StandardListViewItem>> = (0..1000usize)
        .map(|i| {
            let (title, artist) = SAMPLES[i % 6];
            let cells = vec![
                StandardListViewItem::from(SharedString::from(i.to_string())),
                StandardListViewItem::from(SharedString::from(format!("{title} ({i})"))),
                StandardListViewItem::from(SharedString::from(artist)),
                StandardListViewItem::from(SharedString::from("♥".repeat(1 + i % 5))),
                StandardListViewItem::from(SharedString::from((i * 12345).to_string())),
            ];
            ModelRc::new(VecModel::from(cells))
        })
        .collect();

    app.set_rows(ModelRc::new(VecModel::from(rows)));
    app.run()
}
