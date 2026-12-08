use iced::widget::text::Shaping;
use iced::widget::{scrollable, table, text};
use iced::{Element, Length, Size};

const SAMPLES: [(&str, &str); 6] = [
    ("ที่นี่ที่เดิม น้ำตาผู้หญิง", "ปั๊มป์ ฟ้าใส"),
    ("อยู่ต่อเลยได้ไหม", "สิงโต นำโชค"),
    ("ฝั่งฝัน ปิ๊งรัก", "บอดี้สแลม"),
    ("夜に駆ける", "YOASOBI"),
    ("アイドル", "YOASOBI"),
    ("Bohemian Rhapsody", "Queen"),
];

#[derive(Debug, Clone)]
enum Message {}

#[derive(Default)]
struct App;

fn update(_app: &mut App, message: Message) {
    match message {}
}

fn cell<'a>(content: String) -> iced::widget::Text<'a> {
    text(content).shaping(Shaping::Advanced)
}

fn view(_app: &App) -> Element<'_, Message> {
    let rows: Vec<usize> = (0..1000).collect();

    let columns = vec![
        table::column(cell("#".to_string()), |i: usize| cell(i.to_string())),
        table::column(cell("Title".to_string()), |i: usize| {
            let (title, _) = SAMPLES[i % 6];
            cell(format!("{title} ({i})"))
        })
        .width(Length::Fixed(320.0)),
        table::column(cell("Artist".to_string()), |i: usize| {
            let (_, artist) = SAMPLES[i % 6];
            cell(artist.to_string())
        }),
        table::column(cell("Hearts".to_string()), |i: usize| {
            cell("♥".repeat(1 + i % 5))
        }),
        table::column(cell("Views".to_string()), |i: usize| {
            cell((i * 12345).to_string())
        }),
    ];

    let grid = table::table(columns, rows)
        .width(Length::Fill)
        .padding_x(8)
        .padding_y(4)
        .separator_y(1);

    scrollable(grid).width(Length::Fill).height(Length::Fill).into()
}

fn main() -> iced::Result {
    iced::application(App::default, update, view)
        .title("fivehearts-ui-iced")
        .window_size(Size::new(900.0, 600.0))
        .run()
}
